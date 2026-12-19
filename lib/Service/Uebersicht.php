<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IConfig;
use OCP\IDBConnection;
use OCP\IGroupManager;
use OCP\IUser;
use OCP\IUserManager;
use OCP\Util;
use Psr\Log\LoggerInterface;

/**
 * Übersicht der Konten für Administratoren (0.13.0, 19.12.2026, Matthias: „Die Admins der Cloud sollen eine Übersicht der Metadaten der
 * Konten haben. Überlege, was davon Sinn ergibt: Speicherplatz (wer, wie viel, welche Art von Dokumenten), KI-Nutzung, Anwesenheit etc.“).
 *
 * Was drin ist und warum (jede Angabe hat einen Zweck für die Verwaltung):
 * - **Speicher** je Konto: belegt, Kontingent, Papierkorb und Versionen, nach Art der Dateien (Text, Tabellen, Präsentationen, PDF, Bilder,
 *   Videos, Audio, Sonstiges) mit Größe und Anzahl. Zweck: Platz planen, Kontingente setzen, aufräumen. Dazu die Team-Ordner und der freie
 *   Platz auf der Platte.
 * - **Zuletzt aktiv** (Tag, nicht Uhrzeit): letzte Anmeldung oder letzter Zugriff eines Geräts. Zweck: verwaiste Konten finden (kosten
 *   Lizenz und sind ein Sicherheitsrisiko).
 * - **KI-Nutzung** der letzten 30 Tage: Anfragen und Tokens (heimstart zählt sie in hs_nutzung, die übrigen KI-Funktionen von Nextcloud in
 *   openai_quota_usage), und ob das Konto einen eigenen Schlüssel hat. Zweck: Kosten und Grenzen.
 * - **Sicherheit:** Zwei-Faktor an, Zahl der öffentlichen Links, verbundene Geräte und Apps (App-Passwörter). Zweck: Lücken schließen.
 *
 * Bewusst nicht drin: Dateinamen, Inhalte, Gespräche, Uhrzeiten, ein Verlauf der Anwesenheit oder der Status „online“. Das wäre Kontrolle von
 * Verhalten und Leistung, braucht keine Verwaltung und wäre in Deutschland mitbestimmungspflichtig (Betriebsrat), in Spanien und Frankreich
 * ähnlich. Auch so zeigt die Übersicht Angaben je Person: Der Hinweis auf der Seite rät, das Team zu informieren.
 *
 * Rechnet bei jedem Aufruf neu (eine Abfrage je Tabelle, nicht je Konto); bei einigen tausend Konten und Dateien unter einer Sekunde.
 */
class Uebersicht {
	public const ARTEN = ['text', 'tabellen', 'praesentationen', 'pdf', 'bilder', 'videos', 'audio', 'sonstige'];
	private const MAX_KONTEN = 5000;

	public function __construct(
		private IDBConnection $db,
		private IUserManager $nutzer,
		private IGroupManager $gruppen,
		private IConfig $config,
		private Nutzung $nutzung,
		private LoggerInterface $logger,
	) {
	}

	/** Art einer Datei nach ihrem MIME-Typ */
	public static function art(string $mime): string {
		$m = strtolower($mime);
		if (str_starts_with($m, 'image/')) {
			return 'bilder';
		}
		if (str_starts_with($m, 'video/')) {
			return 'videos';
		}
		if (str_starts_with($m, 'audio/')) {
			return 'audio';
		}
		if ($m === 'application/pdf') {
			return 'pdf';
		}
		if (str_contains($m, 'spreadsheet') || str_contains($m, 'ms-excel') || $m === 'text/csv') {
			return 'tabellen';
		}
		if (str_contains($m, 'presentation') || str_contains($m, 'ms-powerpoint')) {
			return 'praesentationen';
		}
		if (str_starts_with($m, 'text/') || str_contains($m, 'wordprocessing') || str_contains($m, 'opendocument.text') || $m === 'application/msword'
			|| $m === 'application/rtf' || str_contains($m, 'excalidraw') || str_contains($m, 'whiteboard')) {
			return 'text';
		}
		return 'sonstige';
	}

	/** @return array<string, mixed> */
	public function daten(): array {
		$jetzt = time();
		$konten = [];
		$this->nutzer->callForAllUsers(function (IUser $u) use (&$konten): void {
			if (count($konten) >= self::MAX_KONTEN) {
				return;
			}
			$uid = $u->getUID();
			$kontingent = $u->getQuota();
			$bytes = ($kontingent === 'none' || $kontingent === '') ? null : Util::computerFileSize($kontingent);
			$konten[$uid] = [
				'uid' => $uid,
				'name' => $u->getDisplayName(),
				'aktiviert' => $u->isEnabled(),
				'admin' => $this->gruppen->isAdmin($uid),
				'aktiv' => self::tag($u->getLastLogin()),
				'kontingent' => $bytes === false || $bytes === null ? null : (int)$bytes,
				'belegt' => 0, 'papierkorb' => 0, 'versionen' => 0, 'dateien' => 0,
				'arten' => array_fill_keys(self::ARTEN, [0, 0]),
				'ki' => ['anfragen' => 0, 'tokens' => 0, 'weitere' => 0, 'schluessel' => false],
				'zweiFaktor' => false, 'links' => 0, 'geraete' => 0,
			];
		});

		$this->speicher($konten);
		$this->geraete($konten);
		$this->sicherheit($konten);
		$this->ki($konten, $jetzt);

		$platte = null;
		$daten = (string)$this->config->getSystemValue('datadirectory', '');
		if ($daten !== '' && is_dir($daten)) {
			$frei = @disk_free_space($daten);
			$gesamt = @disk_total_space($daten);
			if ($frei !== false && $gesamt !== false && $gesamt > 0) {
				$platte = ['frei' => (int)$frei, 'gesamt' => (int)$gesamt];
			}
		}
		return [
			'konten' => array_values($konten),
			'teamordner' => $this->teamordner(),
			'platte' => $platte,
			'tage' => 30,
			'stand' => $jetzt,
			'grenze' => count($konten) >= self::MAX_KONTEN,
		];
	}

	/** Zeitpunkt → Beginn seines Tages (Uhrzeiten zeigt die Übersicht bewusst nicht); 0 bleibt 0 (nie) */
	private static function tag(int $zeit): int {
		if ($zeit <= 0) {
			return 0;
		}
		$t = strtotime('today', $zeit);
		return $t === false ? $zeit : $t;
	}

	/** @param array<string, array<string, mixed>> $konten */
	private function speicher(array &$konten): void {
		try {
			// Persönliche Speicher: home::<konto> (lokal) oder object::user:<konto> (Objektspeicher)
			$qb = $this->db->getQueryBuilder();
			$qb->select('numeric_id', 'id')->from('storages')
				->where($qb->expr()->like('id', $qb->createNamedParameter('home::%')))
				->orWhere($qb->expr()->like('id', $qb->createNamedParameter('object::user:%')));
			$ergebnis = $qb->executeQuery();
			$speicherVon = [];
			while ($z = $ergebnis->fetch()) {
				$id = (string)$z['id'];
				$uid = str_starts_with($id, 'home::') ? substr($id, 6) : substr($id, 13);
				if (isset($konten[$uid])) {
					$speicherVon[(int)$z['numeric_id']] = $uid;
				}
			}
			$ergebnis->closeCursor();
			if ($speicherVon === []) {
				return;
			}
			$mimes = [];
			$qb = $this->db->getQueryBuilder();
			$ergebnis = $qb->select('id', 'mimetype')->from('mimetypes')->executeQuery();
			$ordner = -1;
			while ($z = $ergebnis->fetch()) {
				$mimes[(int)$z['id']] = (string)$z['mimetype'];
				if ($z['mimetype'] === 'httpd/unix-directory') {
					$ordner = (int)$z['id'];
				}
			}
			$ergebnis->closeCursor();

			foreach (array_chunk(array_keys($speicherVon), 500) as $teil) {
				// Belegt, Papierkorb, Versionen: die Größe der drei Wurzelordner
				$qb = $this->db->getQueryBuilder();
				$qb->select('storage', 'path', 'size')->from('filecache')
					->where($qb->expr()->in('storage', $qb->createNamedParameter($teil, IQueryBuilder::PARAM_INT_ARRAY)))
					->andWhere($qb->expr()->in('path', $qb->createNamedParameter(['files', 'files_trashbin', 'files_versions'], IQueryBuilder::PARAM_STR_ARRAY)));
				$ergebnis = $qb->executeQuery();
				$feld = ['files' => 'belegt', 'files_trashbin' => 'papierkorb', 'files_versions' => 'versionen'];
				while ($z = $ergebnis->fetch()) {
					$uid = $speicherVon[(int)$z['storage']];
					$konten[$uid][$feld[(string)$z['path']]] = max(0, (int)$z['size']);
				}
				$ergebnis->closeCursor();

				// Nach Art: Summe und Anzahl je MIME-Typ, nur Dateien unter files/
				$qb = $this->db->getQueryBuilder();
				$qb->select('storage', 'mimetype')
					->selectAlias($qb->func()->sum('size'), 'summe')
					->selectAlias($qb->func()->count('fileid'), 'anzahl')
					->from('filecache')
					->where($qb->expr()->in('storage', $qb->createNamedParameter($teil, IQueryBuilder::PARAM_INT_ARRAY)))
					->andWhere($qb->expr()->like('path', $qb->createNamedParameter('files/%')))
					->andWhere($qb->expr()->neq('mimetype', $qb->createNamedParameter($ordner, IQueryBuilder::PARAM_INT)))
					->andWhere($qb->expr()->gte('size', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
					->groupBy('storage', 'mimetype');
				$ergebnis = $qb->executeQuery();
				while ($z = $ergebnis->fetch()) {
					$uid = $speicherVon[(int)$z['storage']];
					$art = self::art($mimes[(int)$z['mimetype']] ?? '');
					$konten[$uid]['arten'][$art][0] += (int)$z['summe'];
					$konten[$uid]['arten'][$art][1] += (int)$z['anzahl'];
					$konten[$uid]['dateien'] += (int)$z['anzahl'];
				}
				$ergebnis->closeCursor();
			}
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Übersicht, Speicher nicht lesbar: ' . $e->getMessage());
		}
	}

	/** Letzter Zugriff eines Geräts (Browser, Sync, App) zählt als aktiv; dazu die Zahl der App-Passwörter (verbundene Geräte und Apps) */
	private function geraete(array &$konten): void {
		try {
			$qb = $this->db->getQueryBuilder();
			$qb->select('uid', 'type')
				->selectAlias($qb->func()->max('last_activity'), 'zuletzt')
				->selectAlias($qb->func()->count('id'), 'anzahl')
				->from('authtoken')
				->groupBy('uid', 'type');
			$ergebnis = $qb->executeQuery();
			while ($z = $ergebnis->fetch()) {
				$uid = (string)$z['uid'];
				if (!isset($konten[$uid])) {
					continue;
				}
				$konten[$uid]['aktiv'] = max($konten[$uid]['aktiv'], self::tag((int)$z['zuletzt']));
				if ((int)$z['type'] === 1) {
					$konten[$uid]['geraete'] += (int)$z['anzahl'];   // 1 = dauerhaft: App-Passwort eines Geräts oder einer App
				}
			}
			$ergebnis->closeCursor();
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Übersicht, Geräte nicht lesbar: ' . $e->getMessage());
		}
	}

	private function sicherheit(array &$konten): void {
		try {
			$qb = $this->db->getQueryBuilder();
			$qb->select('uid', 'provider_id')->from('twofactor_providers')
				->where($qb->expr()->eq('enabled', $qb->createNamedParameter(1, IQueryBuilder::PARAM_INT)))
				->andWhere($qb->expr()->neq('provider_id', $qb->createNamedParameter('backup_codes')));
			$ergebnis = $qb->executeQuery();
			while ($z = $ergebnis->fetch()) {
				if (isset($konten[(string)$z['uid']])) {
					$konten[(string)$z['uid']]['zweiFaktor'] = true;
				}
			}
			$ergebnis->closeCursor();
		} catch (\Throwable $e) {
			// ohne Zwei-Faktor-Apps gibt es die Tabelle nicht
		}
		try {
			$qb = $this->db->getQueryBuilder();
			$qb->select('uid_owner')->selectAlias($qb->func()->count('id'), 'anzahl')->from('share')
				->where($qb->expr()->eq('share_type', $qb->createNamedParameter(3, IQueryBuilder::PARAM_INT)))   // öffentlicher Link
				->groupBy('uid_owner');
			$ergebnis = $qb->executeQuery();
			while ($z = $ergebnis->fetch()) {
				if (isset($konten[(string)$z['uid_owner']])) {
					$konten[(string)$z['uid_owner']]['links'] = (int)$z['anzahl'];
				}
			}
			$ergebnis->closeCursor();
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Übersicht, Freigaben nicht lesbar: ' . $e->getMessage());
		}
	}

	private function ki(array &$konten, int $jetzt): void {
		$seit = $jetzt - 30 * 86400;
		try {
			foreach ($this->nutzung->summen((int)date('Ymd', $seit)) as $uid => $s) {
				if (isset($konten[$uid])) {
					$konten[$uid]['ki']['anfragen'] = $s['anfragen'];
					$konten[$uid]['ki']['tokens'] = $s['tokens'];
				}
			}
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Übersicht, KI-Nutzung nicht lesbar: ' . $e->getMessage());
		}
		try {
			// Übrige KI-Funktionen von Nextcloud (Assistent in Text, Mail, Talk …), App integration_openai: Tokens für Text (type 0)
			$qb = $this->db->getQueryBuilder();
			$qb->select('user_id')->selectAlias($qb->func()->sum('units'), 'summe')->from('openai_quota_usage')
				->where($qb->expr()->eq('type', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
				->andWhere($qb->expr()->gte('timestamp', $qb->createNamedParameter($seit, IQueryBuilder::PARAM_INT)))
				->groupBy('user_id');
			$ergebnis = $qb->executeQuery();
			while ($z = $ergebnis->fetch()) {
				if (isset($konten[(string)$z['user_id']])) {
					$konten[(string)$z['user_id']]['ki']['weitere'] = (int)$z['summe'];
				}
			}
			$ergebnis->closeCursor();
		} catch (\Throwable $e) {
			// App integration_openai nicht installiert
		}
		try {
			$qb = $this->db->getQueryBuilder();
			$qb->select('userid')->from('preferences')
				->where($qb->expr()->eq('appid', $qb->createNamedParameter(Application::APP_ID)))
				->andWhere($qb->expr()->eq('configkey', $qb->createNamedParameter('llm_key')));
			$ergebnis = $qb->executeQuery();
			while ($z = $ergebnis->fetch()) {
				if (isset($konten[(string)$z['userid']])) {
					$konten[(string)$z['userid']]['ki']['schluessel'] = true;   // nur ob, nie der Schlüssel selbst
				}
			}
			$ergebnis->closeCursor();
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Übersicht, Schlüssel nicht lesbar: ' . $e->getMessage());
		}
	}

	/** @return list<array{name: string, groesse: int}> */
	private function teamordner(): array {
		try {
			$qb = $this->db->getQueryBuilder();
			$qb->select('g.mount_point', 'f.size')->from('group_folders', 'g')
				->leftJoin('g', 'filecache', 'f', $qb->expr()->eq('f.fileid', 'g.root_id'))
				->orderBy('g.mount_point');
			$ergebnis = $qb->executeQuery();
			$liste = [];
			while ($z = $ergebnis->fetch()) {
				$liste[] = ['name' => (string)$z['mount_point'], 'groesse' => max(0, (int)($z['size'] ?? 0))];
			}
			$ergebnis->closeCursor();
			return $liste;
		} catch (\Throwable $e) {
			return [];   // App „Team-Ordner“ nicht installiert
		}
	}
}
