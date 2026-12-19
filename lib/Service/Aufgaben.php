<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\IDBConnection;

/**
 * Wiederkehrende Aufgaben eines Kontos (heimstart 0.11.0, 19.12.2026, Wunsch von Matthias: „jeden Morgen einen Bericht über aktuelle
 * Nachrichten zur Datensicherheit“). Tabelle hs_aufgaben.
 *
 * - Ein Agent (nur solche mit Unterbau Nextcloud; der Assistent hat in OpenClaw eigene Zeitpläne) bekommt zur eingestellten Zeit den Text der
 *   Aufgabe, als hätte die Person ihn geschrieben, und arbeitet mit ihren Rechten (Aufgabenlauf.php, BackgroundJob/Aufgaben.php).
 * - Rhythmus: täglich, werktags (Mo–Fr), wöchentlich (an einem Wochentag) oder monatlich (Tag 1–28, damit es ihn in jedem Monat gibt). Öfter als
 *   einmal am Tag nicht: das hält die Last auf der GPU klein. Die Uhrzeit gilt in der Zeitzone des Kontos.
 * - Höchstens `aufgaben_max` Aufgaben je Konto (Einstellung des Administrators, Vorgabe 5; 0 schaltet die Funktion ab).
 * - Verpasste Termine (Server aus) holt der nächste Lauf einmal nach, danach geht es mit dem nächsten regulären Termin weiter.
 * - privat: Der Text stammt aus einem Gespräch, in dem schon Daten aus der Cloud gelesen waren (Vorschlag eines Agenten). Läufe zählen dann für
 *   den strengen Schutz als privat (kein Internet), sonst könnte ein Agent Daten in den Text einer Aufgabe packen und sie später ohne Schutz
 *   ins Netz tragen. Schreibt die Person den Text selbst um, fällt die Markierung weg.
 */
class Aufgaben {
	public const RHYTHMEN = ['taeglich', 'werktags', 'woechentlich', 'monatlich'];
	public const MAX_TEXT = 2000;
	public const MAX_TITEL = 80;
	public const STUFEN = [0, 3, 5, 10];
	public const FEHLER_PAUSE = 3;
	/** So lange hält ein Lauf seine Aufgabe höchstens (länger als jeder Agentenlauf mit Zuschlag) */
	private const SPERRE = 1200;

	public function __construct(
		private IDBConnection $db,
		private ITimeFactory $zeit,
		private IAppConfig $config,
		private IConfig $nutzerConfig,
	) {
	}

	/** Höchstzahl je Konto (0: Funktion aus) */
	public function max(): int {
		try {
			$n = $this->config->getValueInt(Application::APP_ID, 'aufgaben_max', 5);
		} catch (\Throwable $e) {
			$n = 5;
		}
		return max(0, min(20, $n));
	}

	public function an(): bool {
		return $this->max() > 0;
	}

	public function zeitzone(string $uid): \DateTimeZone {
		$name = $this->nutzerConfig->getUserValue($uid, 'core', 'timezone', '') ?: (string)$this->nutzerConfig->getSystemValue('default_timezone', 'Europe/Berlin');
		try {
			return new \DateTimeZone($name !== '' ? $name : 'Europe/Berlin');
		} catch (\Throwable $e) {
			return new \DateTimeZone('Europe/Berlin');
		}
	}

	/**
	 * Der nächste Termin nach $ab (Unix-Zeit), in der Zeitzone $tz. Fällt die Uhrzeit in die Lücke der Sommerzeit, rückt sie eine Stunde vor.
	 */
	public static function naechsterNach(string $rhythmus, int $tag, string $zeit, \DateTimeZone $tz, int $ab): int {
		[$h, $m] = array_map('intval', explode(':', $zeit) + [0, 0]);
		$tag0 = (new \DateTimeImmutable('@' . $ab))->setTimezone($tz)->setTime(0, 0);
		for ($i = 0; $i <= 62; $i++) {
			$d = $i === 0 ? $tag0 : $tag0->modify('+' . $i . ' days');
			$wd = (int)$d->format('N');
			$passt = match ($rhythmus) {
				'werktags' => $wd <= 5,
				'woechentlich' => $wd === $tag,
				'monatlich' => (int)$d->format('j') === $tag,
				default => true,
			};
			if ($passt) {
				$t = $d->setTime($h, $m)->getTimestamp();
				if ($t > $ab) {
					return $t;
				}
			}
		}
		return $ab + 86400;
	}

	/** @param array<string, mixed> $a */
	public function berechnen(array $a, ?int $ab = null): int {
		return self::naechsterNach($a['rhythmus'], (int)$a['tag'], $a['zeit'], $this->zeitzone($a['uid']), $ab ?? $this->zeit->getTime());
	}

	/**
	 * Eingaben prüfen und vereinheitlichen.
	 *
	 * @param array<string, mixed> $d titel, text, rhythmus, tag, zeit
	 * @return array{titel: string, text: string, rhythmus: string, tag: int, zeit: string}|string Fehler: text_fehlt, zu_lang, rhythmus, tag, zeit
	 */
	public static function pruefen(array $d): array|string {
		$text = trim(str_replace("\r\n", "\n", (string)($d['text'] ?? '')));
		if ($text === '') {
			return 'text_fehlt';
		}
		if (mb_strlen($text) > self::MAX_TEXT) {
			return 'zu_lang';
		}
		$titel = trim(preg_replace('/\s+/u', ' ', (string)($d['titel'] ?? '')) ?? '');
		if ($titel === '') {
			$titel = trim(preg_replace('/\s+/u', ' ', strtok($text, "\n") ?: $text) ?? '');
			$titel = mb_strlen($titel) > 60 ? rtrim(mb_substr($titel, 0, 58)) . ' …' : $titel;
		}
		if (mb_strlen($titel) > self::MAX_TITEL) {
			return 'zu_lang';
		}
		$rhythmus = (string)($d['rhythmus'] ?? '');
		if (!in_array($rhythmus, self::RHYTHMEN, true)) {
			return 'rhythmus';
		}
		$tag = (int)($d['tag'] ?? 0);
		if ($rhythmus === 'woechentlich' && ($tag < 1 || $tag > 7)) {
			return 'tag';
		}
		if ($rhythmus === 'monatlich' && ($tag < 1 || $tag > 28)) {
			return 'tag';
		}
		if (!in_array($rhythmus, ['woechentlich', 'monatlich'], true)) {
			$tag = 0;
		}
		$zeit = trim((string)($d['zeit'] ?? ''));
		if (preg_match('/^([01]?\d|2[0-3]):([0-5]\d)$/', $zeit, $m) !== 1) {
			return 'zeit';
		}
		$zeit = sprintf('%02d:%02d', (int)$m[1], (int)$m[2]);
		return ['titel' => $titel, 'text' => $text, 'rhythmus' => $rhythmus, 'tag' => $tag, 'zeit' => $zeit];
	}

	/** @return array<string, mixed> */
	private function aus(array $z): array {
		$jetzt = $this->zeit->getTime();
		return [
			'id' => (int)$z['id'], 'uid' => (string)$z['uid'], 'agent' => (int)$z['agent'], 'titel' => (string)$z['titel'], 'text' => (string)($z['text'] ?? ''),
			'rhythmus' => (string)$z['rhythmus'], 'tag' => (int)$z['tag'], 'zeit' => (string)$z['zeit'], 'aktiv' => (int)$z['aktiv'] === 1,
			'chat' => isset($z['chat_id']) ? (int)$z['chat_id'] : null, 'naechster' => (int)$z['naechster'], 'letzter' => (int)$z['letzter'],
			'letzterStatus' => (string)($z['letzter_status'] ?? ''), 'fehler' => (int)$z['fehler'], 'privat' => (int)($z['privat'] ?? 0) === 1,
			'laeuft' => (int)$z['laeuft'] > $jetzt - self::SPERRE,
		];
	}

	/** @return list<array<string, mixed>> */
	public function liste(string $uid): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_aufgaben')
			->where($qb->expr()->eq('uid', $qb->createNamedParameter($uid)))
			->orderBy('id', 'ASC')
			->setMaxResults(100);
		$e = $qb->executeQuery();
		$zeilen = $e->fetchAll();
		$e->closeCursor();
		return array_map(fn (array $z): array => $this->aus($z), $zeilen);
	}

	public function holen(string $uid, int $id): ?array {
		$a = $this->holenId($id);
		return $a !== null && $a['uid'] === $uid ? $a : null;
	}

	public function holenId(int $id): ?array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_aufgaben')->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$e = $qb->executeQuery();
		$z = $e->fetch();
		$e->closeCursor();
		return $z === false ? null : $this->aus($z);
	}

	public function anzahl(string $uid): int {
		$qb = $this->db->getQueryBuilder();
		$qb->select($qb->func()->count('*', 'n'))->from('hs_aufgaben')->where($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		$e = $qb->executeQuery();
		$n = (int)$e->fetchOne();
		$e->closeCursor();
		return $n;
	}

	/**
	 * @param array<string, mixed> $d titel, text, rhythmus, tag, zeit
	 * @return int|string Kennung oder Fehler (aus, grenze, text_fehlt, zu_lang, rhythmus, tag, zeit)
	 */
	public function anlegen(string $uid, int $agent, ?int $chatId, array $d, bool $privat = false): int|string {
		if (!$this->an()) {
			return 'aus';
		}
		if ($this->anzahl($uid) >= $this->max()) {
			return 'grenze';
		}
		$p = self::pruefen($d);
		if (is_string($p)) {
			return $p;
		}
		$jetzt = $this->zeit->getTime();
		$naechster = self::naechsterNach($p['rhythmus'], $p['tag'], $p['zeit'], $this->zeitzone($uid), $jetzt);
		$qb = $this->db->getQueryBuilder();
		$qb->insert('hs_aufgaben')->values([
			'uid' => $qb->createNamedParameter($uid),
			'agent' => $qb->createNamedParameter($agent, IQueryBuilder::PARAM_INT),
			'titel' => $qb->createNamedParameter($p['titel']),
			'text' => $qb->createNamedParameter($p['text']),
			'rhythmus' => $qb->createNamedParameter($p['rhythmus']),
			'tag' => $qb->createNamedParameter($p['tag'], IQueryBuilder::PARAM_INT),
			'zeit' => $qb->createNamedParameter($p['zeit']),
			'aktiv' => $qb->createNamedParameter(1, IQueryBuilder::PARAM_INT),
			'chat_id' => $qb->createNamedParameter($chatId, $chatId === null ? IQueryBuilder::PARAM_NULL : IQueryBuilder::PARAM_INT),
			'naechster' => $qb->createNamedParameter($naechster, IQueryBuilder::PARAM_INT),
			'privat' => $qb->createNamedParameter($privat ? 1 : 0, IQueryBuilder::PARAM_INT),
			'erstellt' => $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT),
			'geaendert' => $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT),
		]);
		$qb->executeStatement();
		return $qb->getLastInsertId();
	}

	/**
	 * Ändern (auch der Agent). Der nächste Termin wird neu berechnet, die Fehler zählen von vorn. Ein selbst geänderter Text ist nicht mehr privat.
	 *
	 * @param array<string, mixed> $d
	 * @return array<string, mixed>|string die Aufgabe oder ein Fehler wie bei anlegen
	 */
	public function aendern(string $uid, int $id, int $agent, array $d): array|string {
		$alt = $this->holen($uid, $id);
		if ($alt === null) {
			return 'nicht_gefunden';
		}
		$p = self::pruefen($d);
		if (is_string($p)) {
			return $p;
		}
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_aufgaben')
			->set('agent', $qb->createNamedParameter($agent, IQueryBuilder::PARAM_INT))
			->set('titel', $qb->createNamedParameter($p['titel']))
			->set('text', $qb->createNamedParameter($p['text']))
			->set('rhythmus', $qb->createNamedParameter($p['rhythmus']))
			->set('tag', $qb->createNamedParameter($p['tag'], IQueryBuilder::PARAM_INT))
			->set('zeit', $qb->createNamedParameter($p['zeit']))
			->set('fehler', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->set('naechster', $qb->createNamedParameter(self::naechsterNach($p['rhythmus'], $p['tag'], $p['zeit'], $this->zeitzone($uid), $this->zeit->getTime()), IQueryBuilder::PARAM_INT))
			->set('geaendert', $qb->createNamedParameter($this->zeit->getTime(), IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		if ($p['text'] !== $alt['text']) {
			$qb->set('privat', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT));
		}
		$qb->executeStatement();
		return $this->holen($uid, $id) ?? 'nicht_gefunden';
	}

	/** Pausieren oder fortsetzen; beim Fortsetzen zählt der nächste Termin ab jetzt */
	public function aktivSetzen(string $uid, int $id, bool $an): bool {
		$a = $this->holen($uid, $id);
		if ($a === null) {
			return false;
		}
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_aufgaben')
			->set('aktiv', $qb->createNamedParameter($an ? 1 : 0, IQueryBuilder::PARAM_INT))
			->set('geaendert', $qb->createNamedParameter($this->zeit->getTime(), IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		if ($an) {
			$qb->set('fehler', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT))
				->set('naechster', $qb->createNamedParameter($this->berechnen($a), IQueryBuilder::PARAM_INT));
		}
		return $qb->executeStatement() > 0;
	}

	public function loeschen(string $uid, int $id): bool {
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_aufgaben')
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		return $qb->executeStatement() > 0;
	}

	public function loeschenVon(string $uid): void {
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_aufgaben')->where($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		$qb->executeStatement();
	}

	/** @return list<int> Gespräche, in die Aufgaben schreiben (die räumt Aufraeumen nicht weg) */
	public function chatIds(): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('chat_id')->from('hs_aufgaben')->where($qb->expr()->isNotNull('chat_id'));
		$e = $qb->executeQuery();
		$ids = array_map('intval', $e->fetchFirstColumn());
		$e->closeCursor();
		return array_values(array_unique($ids));
	}

	/** @return list<array<string, mixed>> fällige Aufgaben, die älteste zuerst */
	public function faellige(int $max): array {
		$jetzt = $this->zeit->getTime();
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_aufgaben')
			->where($qb->expr()->eq('aktiv', $qb->createNamedParameter(1, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->gt('naechster', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->lte('naechster', $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->lt('laeuft', $qb->createNamedParameter($jetzt - self::SPERRE, IQueryBuilder::PARAM_INT)))
			->orderBy('naechster', 'ASC')
			->setMaxResults($max);
		$e = $qb->executeQuery();
		$zeilen = $e->fetchAll();
		$e->closeCursor();
		return array_map(fn (array $z): array => $this->aus($z), $zeilen);
	}

	/** Die Aufgabe für einen Lauf halten; false, wenn sie schon ein anderer hält */
	public function sperren(int $id): bool {
		$jetzt = $this->zeit->getTime();
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_aufgaben')
			->set('laeuft', $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->lt('laeuft', $qb->createNamedParameter($jetzt - self::SPERRE, IQueryBuilder::PARAM_INT)));
		return $qb->executeStatement() > 0;
	}

	public function freigeben(int $id): void {
		$this->setzen($id, ['laeuft' => 0]);
	}

	public function naechsterSetzen(int $id, int $zeitpunkt): void {
		$this->setzen($id, ['naechster' => $zeitpunkt]);
	}

	public function chatSetzen(int $id, int $chatId): void {
		$this->setzen($id, ['chat_id' => $chatId]);
	}

	/**
	 * Ergebnis eines Laufs merken. Nach FEHLER_PAUSE Fehlschlägen in Folge pausiert die Aufgabe; $pausieren pausiert sofort (Agent fehlt).
	 *
	 * @return bool ist die Aufgabe jetzt pausiert?
	 */
	public function ergebnis(int $id, string $status, bool $ok, bool $pausieren = false): bool {
		$a = $this->holenId($id);
		if ($a === null) {
			return false;
		}
		$fehler = $ok ? 0 : $a['fehler'] + 1;
		$pause = $pausieren || $fehler >= self::FEHLER_PAUSE;
		$werte = ['letzter' => $this->zeit->getTime(), 'letzter_status' => $status, 'fehler' => $fehler];
		if ($pause) {
			$werte['aktiv'] = 0;
		}
		$this->setzen($id, $werte);
		return $pause && $a['aktiv'];
	}

	/** @param array<string, int|string> $werte */
	private function setzen(int $id, array $werte): void {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_aufgaben')->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		foreach ($werte as $spalte => $wert) {
			$qb->set($spalte, $qb->createNamedParameter($wert, is_int($wert) ? IQueryBuilder::PARAM_INT : IQueryBuilder::PARAM_STR));
		}
		$qb->executeStatement();
	}
}
