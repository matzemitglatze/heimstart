<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Agenten;
use OCA\Heimstart\Service\Assistent;
use OCA\Heimstart\Service\Aufgaben;
use OCA\Heimstart\Service\Erklaerungen;
use OCA\Heimstart\Service\Netz;
use OCA\Heimstart\Service\Sprachmodell;
use OCA\Heimstart\Service\Werkzeuge;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\UserRateLimit;
use OCP\AppFramework\Http\DataResponse;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\IGroupManager;
use OCP\IRequest;
use OCP\IUserSession;
use Psr\Log\LoggerInterface;

/**
 * Agenten anlegen, ändern, löschen (Konten: eigene; Administratoren: vorgefertigte) und die Einstellungen dazu (18.12.2026).
 * Die Oberfläche steht in js/agenteditor.js (Formular), js/chat.js (Auswahl im Chat) und js/verwaltung.js (Verwaltungsseite).
 */
class AgentenController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private Agenten $agenten,
		private Werkzeuge $werkzeuge,
		private Sprachmodell $modell,
		private Assistent $assistent,
		private IGroupManager $gruppen,
		private IUserSession $session,
		private IAppConfig $config,
		private Erklaerungen $erklaerungen,
		private Netz $netz,
		private IConfig $nutzerConfig,
		private LoggerInterface $logger,
		private Aufgaben $aufgaben,
	) {
		parent::__construct($appName, $request);
	}

	private function uid(): ?string {
		return $this->session->getUser()?->getUID();
	}

	/**
	 * Für die Oberfläche: ohne Anweisung fremder Agenten (das Rezept eines geteilten Agenten sieht nur, wer ihn bearbeiten darf);
	 * bei fremden die Werkzeuge, die der Agent für dieses Konto wirklich hat (ein geteilter nur lesende).
	 */
	private function zeigen(array $a, string $uid): array {
		$eigen = !empty($a['eigen']);
		$w = $this->agenten->wirksam($a, $uid);
		return [
			'id' => $a['id'], 'name' => $a['name'], 'symbol' => $a['symbol'], 'farbe' => $a['farbe'], 'beschreibung' => $a['beschreibung'],
			'anweisung' => $eigen ? $a['anweisung'] : '', 'werkzeuge' => $eigen ? $a['werkzeuge'] : $w['gruppen'],
			'internet' => $eigen ? $a['internet'] : $w['internet'], 'seiten' => $eigen ? $a['seiten'] : $w['seiten'],
			'freigabe' => $eigen ? $a['freigabe'] : null,
			'motor' => $a['motor'], 'vorgefertigt' => $a['vorgefertigt'], 'eigen' => $eigen, 'von' => $a['von'] ?? '',
		];
	}

	/** Sprache für Texte: die der Seite, wenn es eine der vier ist, sonst die des Kontos */
	private function sprache(string $uid, string $wunsch = ''): string {
		$wunsch = substr(strtolower($wunsch), 0, 2);
		if (in_array($wunsch, Erklaerungen::SPRACHEN, true)) {
			return $wunsch;
		}
		$l = substr($this->nutzerConfig->getUserValue($uid, 'core', 'lang', 'de'), 0, 2);
		return in_array($l, Erklaerungen::SPRACHEN, true) ? $l : 'en';
	}

	/** Feste Erklärungen zu den Rechten (für den ?-Knopf) */
	#[NoAdminRequired]
	public function erklaerungen(string $sprache = ''): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		return new DataResponse(['themen' => $this->erklaerungen->themen($this->sprache($uid, $sprache), $this->werkzeuge->ordnerName($uid)),
			'chat' => $this->modell->konfiguriert()]);
	}

	/** Eine Frage im Erklär-Fenster beantworten (nur aus den festen Texten) */
	#[NoAdminRequired]
	#[UserRateLimit(limit: 40, period: 600)]
	public function erklaeren(string $thema = '', string $frage = '', array $verlauf = [], string $sprache = ''): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		if (!$this->modell->konfiguriert()) {
			return new DataResponse(['fehler' => 'nicht_eingerichtet'], Http::STATUS_SERVICE_UNAVAILABLE);
		}
		try {
			$antwort = $this->erklaerungen->erklaeren($thema, $frage, array_values(array_filter($verlauf, 'is_array')), $this->sprache($uid, $sprache), $this->werkzeuge->ordnerName($uid), $uid);
		} catch (\InvalidArgumentException $e) {
			return new DataResponse(['fehler' => $e->getMessage()], Http::STATUS_BAD_REQUEST);
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Erklär-Chat gescheitert: ' . $e->getMessage());
			return new DataResponse(['fehler' => 'keine_antwort'], Http::STATUS_BAD_GATEWAY);
		}
		return new DataResponse(['antwort' => $antwort]);
	}

	/** @return list<array{id: string, name: string}> */
	/** Entwurf einer Anweisung (Editor, Knopf „Anweisung vorschlagen lassen“) */
	#[NoAdminRequired]
	#[UserRateLimit(limit: 20, period: 600)]
	public function entwurf(string $name = '', string $beschreibung = '', string $anweisung = '', array $rechte = [], string $sprache = ''): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		if (!$this->modell->konfiguriert()) {
			return new DataResponse(['fehler' => 'nicht_eingerichtet'], Http::STATUS_SERVICE_UNAVAILABLE);
		}
		try {
			$text = $this->erklaerungen->entwurf($name, $beschreibung, $anweisung, array_values(array_filter($rechte, 'is_string')), $this->sprache($uid, $sprache), $uid);
		} catch (\InvalidArgumentException $e) {
			return new DataResponse(['fehler' => $e->getMessage()], Http::STATUS_BAD_REQUEST);
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Entwurf einer Anweisung gescheitert: ' . $e->getMessage());
			return new DataResponse(['fehler' => 'keine_antwort'], Http::STATUS_BAD_GATEWAY);
		}
		return new DataResponse(['anweisung' => $text]);
	}

	private function gruppenListe(?string $uid): array {
		$liste = [];
		$ids = $uid === null ? array_map(static fn ($g) => $g->getGID(), $this->gruppen->search('', 300)) : $this->agenten->gruppenVon($uid);
		foreach ($ids as $gid) {
			$g = $this->gruppen->get($gid);
			if ($g !== null && ($uid === null || $gid !== 'admin')) {
				$liste[] = ['id' => $gid, 'name' => $g->getDisplayName()];
			}
		}
		usort($liste, static fn (array $x, array $y): int => strcasecmp($x['name'], $y['name']));
		return $liste;
	}

	/**
	 * Zugriff aller Agenten auf die Dokumente dieses Kontos erlauben oder verbieten (0.12.0). Vorgabe: erlaubt. Gilt nur für das eigene Konto.
	 */
	#[NoAdminRequired]
	public function dokumente(bool $an = true): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		$this->agenten->dokumenteSetzen($uid, $an);
		return new DataResponse(['dokumente' => $this->agenten->dokumenteErlaubt($uid)]);
	}

	/** Alles, was das Chat-Fenster über die Agenten wissen muss */
	#[NoAdminRequired]
	public function liste(): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		$sichtbar = $this->agenten->sichtbar($uid);
		$erlaubt = $this->agenten->werkzeugeFuerEigene();
		return new DataResponse([
			'agenten' => array_map(fn (array $a): array => $this->zeigen($a, $uid), $sichtbar),
			'standard' => $this->agenten->standard($uid, $sichtbar),
			'darfAnlegen' => $this->modell->konfiguriert() && $this->agenten->eigeneErlaubt(),
			'darfTeilen' => $this->agenten->teilenErlaubt(),
			'werkzeuge' => array_values(array_filter($this->werkzeuge->gruppen(), static fn (array $g): bool => in_array($g['id'], $erlaubt, true))),
			'gruppen' => $this->agenten->teilenErlaubt() ? $this->gruppenListe($uid) : [],
			'admin' => $this->agenten->istAdmin($uid),
			'ordner' => $this->werkzeuge->ordnerName($uid),
			'internet' => $this->agenten->internetFuerEigene(),
			'suche' => $this->netz->sucheVerfuegbar(),
			'aufgaben' => $this->aufgaben->max(),
			'dokumente' => $this->agenten->dokumenteErlaubt($uid),
		]);
	}

	/** Eigenen Agenten anlegen (Administratoren über die Verwaltungsseite: vorgefertigt, mit vorgefertigt = true) */
	#[NoAdminRequired]
	#[UserRateLimit(limit: 30, period: 600)]
	public function anlegen(array $agent = []): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		if (!$this->modell->konfiguriert() && ($agent['motor'] ?? '') !== 'openclaw') {
			return new DataResponse(['fehler' => 'nicht_eingerichtet'], Http::STATUS_SERVICE_UNAVAILABLE);
		}
		$ergebnis = $this->agenten->speichern($uid, null, $agent, !empty($agent['vorgefertigt']));
		return $this->antwort($uid, $ergebnis);
	}

	#[NoAdminRequired]
	#[UserRateLimit(limit: 60, period: 600)]
	public function aendern(int $id, array $agent = []): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		return $this->antwort($uid, $this->agenten->speichern($uid, $id, $agent));
	}

	private function antwort(string $uid, array|string $ergebnis): DataResponse {
		if (is_string($ergebnis)) {
			$code = match ($ergebnis) {
				'nicht_gefunden' => Http::STATUS_NOT_FOUND,
				'nicht_erlaubt' => Http::STATUS_FORBIDDEN,
				default => Http::STATUS_BAD_REQUEST,
			};
			return new DataResponse(['fehler' => $ergebnis], $code);
		}
		if ($ergebnis['vorgefertigt']) {
			return new DataResponse(['agent' => $this->zeigenVerwaltung($ergebnis)]);
		}
		$sichtbar = $this->agenten->fuer($uid, $ergebnis['id']);
		return new DataResponse(['agent' => $sichtbar !== null ? $this->zeigen($sichtbar, $uid) : $this->zeigenVerwaltung($ergebnis)]);
	}

	#[NoAdminRequired]
	public function loeschen(int $id): DataResponse {
		$uid = $this->uid();
		if ($uid === null || !$this->agenten->loeschen($uid, $id)) {
			return new DataResponse(['fehler' => 'nicht_gefunden'], Http::STATUS_NOT_FOUND);
		}
		return new DataResponse(['ok' => true]);
	}

	// ---------- Nur Administrator (ohne NoAdminRequired) ----------

	private function zeigenVerwaltung(array $a): array {
		return ['id' => $a['id'], 'name' => $a['name'], 'symbol' => $a['symbol'], 'farbe' => $a['farbe'], 'beschreibung' => $a['beschreibung'],
			'anweisung' => $a['anweisung'], 'werkzeuge' => $a['werkzeuge'], 'freigabe' => $a['freigabe'], 'motor' => $a['motor'], 'ziel' => $a['ziel'],
			'internet' => $a['internet'], 'seiten' => $a['seiten'], 'vorgefertigt' => $a['vorgefertigt'], 'eigen' => true, 'von' => ''];
	}

	/** Verwaltungsseite: Verbindung zum Sprachmodell, vorgefertigte Agenten, Regeln für eigene Agenten */
	public function verwaltung(): DataResponse {
		return new DataResponse([
			'url' => $this->modell->url(),
			'keyGesetzt' => $this->modell->keyGesetzt(),
			'verbunden' => $this->modell->konfiguriert(),
			'modell' => $this->modell->modell(),
			'denken' => $this->modell->denken(),
			'eigene' => $this->agenten->eigeneErlaubt(),
			'teilen' => $this->agenten->teilenErlaubt(),
			'werkzeugeEigene' => $this->agenten->werkzeugeFuerEigene(),
			'werkzeuge' => $this->werkzeuge->gruppen(),
			'internet' => $this->agenten->internetFuerEigene(),
			'sucheUrl' => $this->netz->sucheUrl(),
			'streng' => $this->agenten->streng(),
			'aufgabenMax' => $this->aufgaben->max(),
			'gruppen' => $this->gruppenListe(null),
			'vorgefertigte' => array_map(fn (array $a): array => $this->zeigenVerwaltung($a), $this->agenten->vorgefertigte()),
			'openclaw' => ['verbunden' => $this->assistent->konfiguriert(), 'ziele' => $this->assistent->ziele()],
		]);
	}

	/** Verwaltungsseite speichern; ein leerer Schlüssel lässt den alten unverändert */
	public function verwaltungSpeichern(string $url = '', string $key = '', string $modell = '', string $denken = '', bool $eigene = true, bool $teilen = true, array $werkzeugeEigene = [],
		?string $internet = null, ?string $sucheUrl = null, ?string $streng = null, ?int $aufgabenMax = null): DataResponse {
		$url = trim($url);
		if ($url !== '' && preg_match('#^https?://[^\s/]+(/\S*)?$#', $url) !== 1) {
			return new DataResponse(['fehler' => 'adresse'], Http::STATUS_BAD_REQUEST);
		}
		if ($sucheUrl !== null && trim($sucheUrl) !== '' && preg_match('#^https?://[^\s/]+(/\S*)?$#', trim($sucheUrl)) !== 1) {
			return new DataResponse(['fehler' => 'adresse'], Http::STATUS_BAD_REQUEST);
		}
		if ($internet !== null) {
			$this->config->setValueString(Application::APP_ID, 'agenten_internet', isset(Agenten::INTERNET[$internet]) ? $internet : 'aus');
		}
		if ($sucheUrl !== null) {
			$this->config->setValueString(Application::APP_ID, 'suche_url', rtrim(trim($sucheUrl), '/'));
		}
		if ($streng !== null) {
			$this->config->setValueString(Application::APP_ID, 'agenten_streng', in_array($streng, Agenten::STRENG, true) ? $streng : 'alle');
		}
		if ($aufgabenMax !== null) {
			$this->config->setValueInt(Application::APP_ID, 'aufgaben_max', in_array($aufgabenMax, Aufgaben::STUFEN, true) ? $aufgabenMax : 5);
		}
		$this->config->setValueString(Application::APP_ID, 'agenten_url', rtrim($url, '/'));
		if (trim($key) !== '') {
			$this->config->setValueString(Application::APP_ID, 'agenten_key', trim($key), sensitive: true);
		}
		if (trim($modell) !== '' && preg_match('#^[A-Za-z0-9._:/@-]{1,120}$#', trim($modell)) === 1) {
			$this->config->setValueString(Application::APP_ID, 'agenten_modell', trim($modell));
		}
		$this->config->setValueString(Application::APP_ID, 'agenten_denken', in_array($denken, ['low', 'medium', 'high', 'xhigh'], true) ? $denken : '');
		$this->config->setValueString(Application::APP_ID, 'agenten_eigene', $eigene ? '1' : '0');
		$this->config->setValueString(Application::APP_ID, 'agenten_teilen', $teilen ? '1' : '0');
		$gruppen = array_values(array_intersect(array_keys(Werkzeuge::GRUPPEN), array_map('strval', $werkzeugeEigene)));
		$this->config->setValueString(Application::APP_ID, 'agenten_werkzeuge', implode(',', $gruppen));
		return new DataResponse(['ok' => true]);
	}

	/** Verwaltungsseite: erreicht Nextcloud das Sprachmodell? (Schlüssel leer = gespeicherter) */
	public function pruefen(string $url = '', string $key = ''): DataResponse {
		$url = trim($url) !== '' ? trim($url) : $this->modell->url();
		if ($url === '' || preg_match('#^https?://[^\s/]+(/\S*)?$#', $url) !== 1) {
			return new DataResponse(['ergebnis' => 'nicht_erreichbar', 'modelle' => []]);
		}
		$key = trim($key) !== '' ? trim($key) : $this->modell->gespeicherterKey();
		return new DataResponse($this->modell->pruefen($url, $key));
	}
}
