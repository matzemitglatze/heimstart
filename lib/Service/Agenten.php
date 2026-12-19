<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\IDBConnection;
use OCP\IGroupManager;
use OCP\IUserManager;

/**
 * Agenten im KI-Chat (18.12.2026, Matthias: „Gleich A und B zusammen umsetzen“).
 *
 * - **Vorgefertigt (A):** legt der Administrator an (Verwaltungsseite oder `occ heimstart:agenten-vorlagen`) und gibt sie für alle
 *   oder für Gruppen frei. Unterbau „nextcloud“ (eigener Lauf, Rechte der fragenden Person) oder „openclaw“ (ein Agent im Gateway,
 *   arbeitet mit dem Konto des Assistenten; nur der Administrator kann das wählen).
 * - **Eigene (B):** legt jedes Konto selbst an, wenn der Administrator es erlaubt, und teilt sie mit seinen Gruppen. Unterbau immer
 *   „nextcloud“. Wer einen geteilten Agenten nutzt, nutzt ihn mit den eigenen Rechten; geteilt wird nur das Rezept, nie Daten.
 * - **Der Assistent (Agent 0):** OpenClaw wie bisher, steht in keiner Tabelle, nur wenn das Gateway verbunden ist. Seit 0.13.0
 *   (19.12.2026, Matthias: „Wenn man den Assistenten in der Nav-Bar öffnet, dann ist automatisch ein Agent ausgewählt. Stattdessen soll nur
 *   optional ein Agent ausgewählt werden können“) gibt es ihn auch ohne OpenClaw: dann ein eingebauter Assistent auf dem Sprachmodell der
 *   Agenten (Unterbau „nextcloud“, Rechte STANDARD_WERKZEUGE). Vorher begann jedes Gespräch in der Firmen-Cloud mit der ersten Vorlage.
 *
 * App-Einstellungen: agenten_eigene (1/0, Konten dürfen eigene anlegen), agenten_teilen (1/0, mit ihren Gruppen teilen),
 * agenten_werkzeuge (Werkzeug-Gruppen, die eigene Agenten haben dürfen; leer/fehlt = alle), agenten_internet (seit 0.10.0: höchste
 * Internet-Stufe eigener Agenten, 'aus' (Vorgabe), 'liste' oder 'alle'; vorgefertigte Agenten stellt der Administrator selbst ein),
 * agenten_streng (seit 0.10.1: strenger Schutz, 'alle' (Vorgabe: bei Agenten mit dem ganzen Internet), 'immer' (auch bei bestimmten Seiten)
 * oder 'aus'; siehe strengFuer).
 *
 * Seit 0.12.0 (19.12.2026): Agenten aus Vorlagen erscheinen in der Sprache des Kontos (Vorlagen::uebersetzen), und jedes Konto kann
 * allen Agenten den Zugriff auf seine Dokumente verbieten (Nutzer-Einstellung heimstart/dokumente = '0'; Vorgabe: erlaubt).
 *
 * Internet je Agent (0.10.0): 'aus', 'liste' (nur die Seiten in „seiten“) oder 'alle' (suchen und öffentliche Seiten lesen). Schreiben im
 * Internet (Formulare, Bestellungen, Anmelden) gibt es bewusst nicht, siehe Netz.php.
 */
class Agenten {
	public const ASSISTENT = 0;
	public const FARBEN = ['blau', 'gruen', 'orange', 'rot', 'lila', 'tuerkis', 'gelb', 'grau'];
	public const MAX_NAME = 40;
	public const MAX_BESCHREIBUNG = 200;
	public const MAX_ANWEISUNG = 8000;
	/** So viele Agenten antworten höchstens auf eine Nachricht (mehrere @-Erwähnungen) */
	public const MAX_ANTWORTER = 3;
	public const INTERNET = ['aus' => 0, 'liste' => 1, 'alle' => 2];
	public const STRENG = ['alle', 'immer', 'aus'];
	/** Werkzeug-Gruppen, die an Dokumente gehen: Verbietet ein Konto den Zugriff, fallen sie für alle Agenten weg (0.12.0) */
	public const DOKUMENTE = ['dateien_lesen', 'dateien_anlegen', 'dateien_aendern', 'wissen'];
	/** Name des Assistenten, wenn er nur die Rolle ist (Vorgabe „Assistent“): je Sprache */
	private const ROLLE = ['de' => 'Assistent', 'en' => 'Assistant', 'es' => 'Asistente', 'fr' => 'Assistant'];
	/**
	 * Was der eingebaute Assistent (ohne OpenClaw, 0.13.0) darf: Dateien lesen und Änderungen vorschlagen (wie die Vorlagen; fällt weg, wenn
	 * das Konto den Zugriff auf seine Dokumente verbietet), Termine und Kontakte lesen, im Wissen suchen. Alles Weitere fragt er im Gespräch an.
	 */
	public const STANDARD_WERKZEUGE = ['dateien_lesen', 'dateien_aendern', 'termine_lesen', 'kontakte_lesen', 'wissen'];

	public function __construct(
		private IDBConnection $db,
		private ITimeFactory $zeit,
		private IGroupManager $gruppen,
		private IUserManager $nutzer,
		private IAppConfig $config,
		private IConfig $nutzerConfig,
		private Assistent $assistent,
		private Sprachmodell $modell,
		private Anfragen $anfragen,
	) {
	}

	// ---------- Einstellungen ----------

	public function eigeneErlaubt(): bool {
		return $this->config->getValueString(Application::APP_ID, 'agenten_eigene', '1') !== '0';
	}

	public function teilenErlaubt(): bool {
		return $this->config->getValueString(Application::APP_ID, 'agenten_teilen', '1') !== '0';
	}

	/** Höchste Internet-Stufe für eigene Agenten (und für Rechte, die eine Person im Gespräch erlaubt) */
	public function internetFuerEigene(): string {
		$w = $this->config->getValueString(Application::APP_ID, 'agenten_internet', 'aus');
		return isset(self::INTERNET[$w]) ? $w : 'aus';
	}

	/** Strenger Schutz (0.10.1): 'alle' (Vorgabe), 'immer' oder 'aus' */
	public function streng(): string {
		$w = $this->config->getValueString(Application::APP_ID, 'agenten_streng', 'alle');
		return in_array($w, self::STRENG, true) ? $w : 'alle';
	}

	/**
	 * Gilt der strenge Schutz für diese Internet-Stufe? Dann gibt es in einem Gespräch kein Internet mehr, sobald darin Daten aus der Cloud
	 * gelesen wurden (Dateien, Termine, Kontakte, Wissen, eine geöffnete Datei als Kontext, Antworten des Assistenten). Grund: Wer private
	 * Daten im Kontext hat und Seiten öffnen kann, kann sie hinaustragen, im schlimmsten Fall über die Auswahl unter den Links einer
	 * präparierten Seite. Die Regel „keine selbst gebauten Adressen“ (Netz.php) macht das nur mühsam, nicht unmöglich.
	 */
	public function strengFuer(string $internet): bool {
		$s = $this->streng();
		return $internet !== 'aus' && ($s === 'immer' || ($s === 'alle' && $internet === 'alle'));
	}

	private static function kleinere(string $a, string $b): string {
		return (self::INTERNET[$a] ?? 0) <= (self::INTERNET[$b] ?? 0) ? $a : $b;
	}

	/** @return list<string> Werkzeug-Gruppen, die eigene Agenten der Konten haben dürfen (ohne Internet, das hat eigene Stufen) */
	public function werkzeugeFuerEigene(): array {
		$alle = array_values(array_diff(array_keys(Werkzeuge::GRUPPEN), ['internet']));
		if (!$this->config->hasKey(Application::APP_ID, 'agenten_werkzeuge')) {
			return $alle;
		}
		$wert = $this->config->getValueString(Application::APP_ID, 'agenten_werkzeuge', '');
		return array_values(array_intersect($alle, array_filter(array_map('trim', explode(',', $wert)))));
	}

	/** Dürfen Agenten an die Dokumente dieses Kontos (lesen, anlegen, Änderungen vorschlagen, Wissen)? Vorgabe: ja */
	public function dokumenteErlaubt(string $uid): bool {
		return $this->nutzerConfig->getUserValue($uid, Application::APP_ID, 'dokumente', '1') !== '0';
	}

	public function dokumenteSetzen(string $uid, bool $erlaubt): void {
		if ($erlaubt) {
			$this->nutzerConfig->deleteUserValue($uid, Application::APP_ID, 'dokumente');
		} else {
			$this->nutzerConfig->setUserValue($uid, Application::APP_ID, 'dokumente', '0');
		}
	}

	/** Sprache des Kontos (zwei Buchstaben), sonst die Vorgabe der Cloud */
	public function sprache(string $uid): string {
		$l = $this->nutzerConfig->getUserValue($uid, 'core', 'lang', '') ?: (string)$this->nutzerConfig->getSystemValue('default_language', 'de');
		return strtolower(substr($l !== '' ? $l : 'de', 0, 2));
	}

	public function istAdmin(string $uid): bool {
		return $this->gruppen->isAdmin($uid);
	}

	/** @return list<string> */
	public function gruppenVon(string $uid): array {
		$nutzer = $this->nutzer->get($uid);
		return $nutzer === null ? [] : $this->gruppen->getUserGroupIds($nutzer);
	}

	// ---------- Lesen ----------

	/** @return array<string, mixed> */
	private function aus(array $z): array {
		$freigabe = json_decode((string)($z['freigabe'] ?? ''), true);
		return [
			'id' => (int)$z['id'],
			'besitzer' => (string)$z['besitzer'],
			'vorgefertigt' => (int)$z['vorgefertigt'] === 1,
			'name' => (string)$z['name'],
			'symbol' => (string)($z['symbol'] ?? ''),
			'farbe' => (string)($z['farbe'] ?? 'blau'),
			'beschreibung' => (string)($z['beschreibung'] ?? ''),
			'anweisung' => (string)($z['anweisung'] ?? ''),
			'vorlage' => (string)($z['vorlage'] ?? ''),
			'werkzeuge' => array_values(array_filter(explode(',', (string)($z['werkzeuge'] ?? '')))),
			'freigabe' => [
				'alle' => is_array($freigabe) && !empty($freigabe['alle']),
				'gruppen' => is_array($freigabe) && is_array($freigabe['gruppen'] ?? null) ? array_values(array_map('strval', $freigabe['gruppen'])) : [],
			],
			'motor' => (string)$z['motor'] === 'openclaw' ? 'openclaw' : 'nextcloud',
			'ziel' => (string)($z['ziel'] ?? ''),
			'internet' => isset(self::INTERNET[(string)($z['internet'] ?? '')]) ? (string)$z['internet'] : 'aus',
			'seiten' => Netz::seitenListe((string)($z['seiten'] ?? '')),
			'erstellt' => (int)$z['erstellt'],
			'geaendert' => (int)$z['geaendert'],
		];
	}

	/**
	 * Der Assistent als Agent 0: OpenClaw, wenn das Gateway eingetragen ist, sonst der eingebaute auf dem Sprachmodell der Agenten (0.13.0),
	 * ohne beides keiner.
	 */
	public function assistent(): ?array {
		$openclaw = $this->assistent->konfiguriert();
		if (!$openclaw && !$this->modell->konfiguriert()) {
			return null;
		}
		$name = 'Assistent';
		try {
			$name = $this->config->getValueString(Application::APP_ID, 'assistent_name', 'Assistent') ?: 'Assistent';
		} catch (\Throwable $e) {
			// Vorgabe
		}
		return ['id' => self::ASSISTENT, 'besitzer' => '', 'vorgefertigt' => true, 'name' => $name, 'symbol' => '', 'farbe' => 'assistent',
			'beschreibung' => '', 'anweisung' => '', 'vorlage' => '', 'werkzeuge' => $openclaw ? [] : self::STANDARD_WERKZEUGE,
			'freigabe' => ['alle' => true, 'gruppen' => []], 'motor' => $openclaw ? 'openclaw' : 'nextcloud',
			'ziel' => '', 'internet' => 'aus', 'seiten' => [], 'erstellt' => 0, 'geaendert' => 0];
	}

	/** @return list<array<string, mixed>> */
	private function zeilen(?bool $vorgefertigt = null): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_agenten')->orderBy('name', 'ASC')->setMaxResults(2000);
		if ($vorgefertigt !== null) {
			$qb->where($qb->expr()->eq('vorgefertigt', $qb->createNamedParameter($vorgefertigt ? 1 : 0, IQueryBuilder::PARAM_INT)));
		}
		$ergebnis = $qb->executeQuery();
		$zeilen = $ergebnis->fetchAll();
		$ergebnis->closeCursor();
		return array_map(fn (array $z): array => $this->aus($z), $zeilen);
	}

	public function holen(int $id): ?array {
		if ($id === self::ASSISTENT) {
			return $this->assistent();
		}
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_agenten')->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		$ergebnis = $qb->executeQuery();
		$z = $ergebnis->fetch();
		$ergebnis->closeCursor();
		return $z === false ? null : $this->aus($z);
	}

	/** Ist der Unterbau dieses Agenten gerade eingerichtet? */
	private function lauffaehig(array $a): bool {
		return $a['motor'] === 'openclaw' ? $this->assistent->konfiguriert() : $this->modell->konfiguriert();
	}

	/**
	 * Alle Agenten, die dieses Konto benutzen darf, in der Reihenfolge der Auswahl: der Assistent, vorgefertigte, eigene, geteilte.
	 * Jeder Eintrag bekommt zusätzlich: eigen (darf bearbeiten), von (Anzeigename, wer ihn geteilt hat).
	 *
	 * @return list<array<string, mixed>>
	 */
	public function sichtbar(string $uid): array {
		$meine = $this->gruppenVon($uid);
		$sprache = $this->sprache($uid);
		$liste = [[], [], [], []];
		$assistent = $this->assistent();
		if ($assistent !== null) {
			// Heißt er nur „Assistent“ (die Rolle), dann in der Sprache des Kontos; ein echter Name bleibt
			if (in_array(mb_strtolower($assistent['name']), array_map('mb_strtolower', self::ROLLE), true)) {
				$assistent['name'] = self::ROLLE[$sprache] ?? $assistent['name'];
			}
			$liste[0][] = $assistent + ['eigen' => false, 'von' => ''];
		}
		foreach ($this->zeilen() as $a) {
			if (!$this->lauffaehig($a)) {
				continue;
			}
			$fuerMich = $a['freigabe']['alle'] || array_intersect($meine, $a['freigabe']['gruppen']) !== [];
			if ($a['vorgefertigt']) {
				if ($fuerMich) {
					$liste[1][] = Vorlagen::uebersetzen($a, $sprache) + ['eigen' => false, 'von' => ''];
				}
			} elseif ($a['besitzer'] === $uid) {
				$liste[2][] = $a + ['eigen' => true, 'von' => ''];
			} elseif ($fuerMich && $this->teilenErlaubt()) {
				$liste[3][] = $a + ['eigen' => false, 'von' => (string)($this->nutzer->get($a['besitzer'])?->getDisplayName() ?? $a['besitzer'])];
			}
		}
		return array_merge(...$liste);
	}

	/** Ein Agent, den dieses Konto benutzen darf */
	public function fuer(string $uid, int $id, ?array $sichtbar = null): ?array {
		foreach ($sichtbar ?? $this->sichtbar($uid) as $a) {
			if ($a['id'] === $id) {
				return $a;
			}
		}
		return null;
	}

	/** Mit wem ein neues Gespräch beginnt: der Assistent (seit 0.13.0 immer da, wenn ein Sprachmodell eingetragen ist), sonst der erste */
	public function standard(string $uid, ?array $sichtbar = null): ?int {
		$sichtbar ??= $this->sichtbar($uid);
		return $sichtbar === [] ? null : $sichtbar[0]['id'];
	}

	/** Für die Verwaltungsseite */
	public function vorgefertigte(): array {
		return $this->zeilen(true);
	}

	// ---------- Werkzeuge ----------

	/**
	 * Welche Werkzeug-Gruppen dieser Agent für dieses Konto wirklich hat: die eingestellten, bei eigenen Agenten nur die vom Administrator
	 * erlaubten, und bei Agenten, die ein anderes Konto geteilt hat, nur lesende (eine fremde Anweisung soll nichts anlegen können).
	 *
	 * @return list<string>
	 */
	public function wirksameWerkzeuge(array $agent, string $uid): array {
		if ($agent['motor'] !== 'nextcloud') {
			return [];
		}
		$gruppen = array_diff($agent['werkzeuge'], ['internet']);
		if (!$agent['vorgefertigt']) {
			$gruppen = array_intersect($gruppen, $this->werkzeugeFuerEigene());
			if ($agent['besitzer'] !== $uid) {
				$gruppen = array_diff($gruppen, Werkzeuge::SCHREIBEND);
			}
		}
		return array_values(array_intersect(array_keys(Werkzeuge::GRUPPEN), $gruppen));
	}

	/**
	 * Alles, was der Agent in diesem Gespräch wirklich darf (0.10.0): Werkzeug-Gruppen (eingestellt und im Gespräch erlaubt), Internet-Stufe
	 * mit Seiten, und was er noch anfragen kann. Anfragen kann er nur Rechte, die der Administrator eigenen Agenten erlaubt; ein geteilter
	 * Agent nichts, was anlegt oder ändert. Internet nur, wenn eigene Agenten das ganze Internet lesen dürfen.
	 *
	 * @return array{gruppen: list<string>, internet: string, seiten: list<string>, anfragbar: list<string>}
	 */
	public function wirksam(array $agent, string $uid, ?int $chatId = null): array {
		if ($agent['motor'] !== 'nextcloud') {
			return ['gruppen' => [], 'internet' => 'aus', 'seiten' => [], 'anfragbar' => []];
		}
		$fremd = !$agent['vorgefertigt'] && $agent['besitzer'] !== $uid;
		$max = $this->internetFuerEigene();
		$gruppen = $this->wirksameWerkzeuge($agent, $uid);
		// Hat die Person den Zugriff auf ihre Dokumente verboten, gibt es dafür weder Werkzeuge noch Anfragen (0.12.0)
		$ohne = $this->dokumenteErlaubt($uid) ? [] : self::DOKUMENTE;
		$gruppen = array_values(array_diff($gruppen, $ohne));
		$internet = $agent['vorgefertigt'] ? $agent['internet'] : self::kleinere($agent['internet'], $max);
		$seiten = $agent['seiten'];
		if ($internet === 'liste' && $seiten === []) {
			$internet = 'aus';
		}
		$fuerAnfragen = array_values(array_diff($this->werkzeugeFuerEigene(), $fremd ? Werkzeuge::SCHREIBEND : [], $ohne));
		if ($chatId !== null && $chatId > 0) {
			foreach ($this->anfragen->erlaubteRechte($chatId, (int)$agent['id']) as $r) {
				if ($r === 'internet') {
					if ($max === 'alle') {
						$internet = 'alle';
					}
				} elseif (in_array($r, $fuerAnfragen, true) && !in_array($r, $gruppen, true)) {
					$gruppen[] = $r;
				}
			}
		}
		$gruppen = array_values(array_intersect(array_keys(Werkzeuge::GRUPPEN), $gruppen));
		$anfragbar = array_values(array_diff($fuerAnfragen, $gruppen));
		if ($internet !== 'alle' && $max === 'alle') {
			$anfragbar[] = 'internet';
		}
		return ['gruppen' => $gruppen, 'internet' => $internet, 'seiten' => $internet === 'liste' ? $seiten : [], 'anfragbar' => $anfragbar];
	}

	/** Recht dauerhaft geben (Anfrage im Gespräch, „Immer“), nur bei eigenen Agenten */
	public function rechtDauerhaft(string $uid, int $id, string $recht): bool {
		$a = $this->holen($id);
		if ($a === null || $a['vorgefertigt'] || $a['besitzer'] !== $uid) {
			return false;
		}
		if ($recht === 'internet') {
			if ($this->internetFuerEigene() !== 'alle') {
				return false;
			}
			$werte = ['internet' => 'alle'];
		} else {
			if (!in_array($recht, $this->werkzeugeFuerEigene(), true)) {
				return false;
			}
			$werte = ['werkzeuge' => implode(',', array_values(array_unique(array_merge($a['werkzeuge'], [$recht]))))];
		}
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_agenten');
		foreach ($werte + ['geaendert' => $this->zeit->getTime()] as $spalte => $wert) {
			$qb->set($spalte, $qb->createNamedParameter($wert, is_int($wert) ? IQueryBuilder::PARAM_INT : IQueryBuilder::PARAM_STR));
		}
		$qb->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		return $qb->executeStatement() > 0;
	}

	// ---------- @-Erwähnungen ----------

	/**
	 * Welche Agenten eine Nachricht anspricht („@Schreibhilfe kannst du …“), in der Reihenfolge der Nennung, jeder einmal, höchstens drei.
	 * Nur Nachrichten von Menschen werden so gelesen: Antworten von Agenten lösen nie einen anderen Agenten aus.
	 *
	 * @param list<array<string, mixed>> $sichtbar
	 * @return list<int>
	 */
	public static function erwaehnungen(string $text, array $sichtbar): array {
		$namen = [];
		foreach ($sichtbar as $a) {
			$namen[] = [$a['id'], mb_strtolower($a['name'])];
			if (($a['alias'] ?? '') !== '') {
				$namen[] = [$a['id'], mb_strtolower($a['alias'])];   // gespeicherter Name eines übersetzten Agenten (0.12.0)
			}
		}
		usort($namen, static fn (array $x, array $y): int => mb_strlen($y[1]) <=> mb_strlen($x[1]));   // längster Name zuerst
		$gefunden = [];
		$klein = mb_strtolower($text);
		$pos = 0;
		while (($pos = mb_strpos($klein, '@', $pos)) !== false) {
			$vorher = $pos > 0 ? mb_substr($klein, $pos - 1, 1) : ' ';
			$pos++;
			if (preg_match('/[\p{L}\p{N}._-]/u', $vorher) === 1) {
				continue;   // E-Mail-Adresse, kein Aufruf
			}
			$rest = mb_substr($klein, $pos, 80);
			foreach ($namen as [$id, $name]) {
				if ($name !== '' && str_starts_with($rest, $name)) {
					$danach = mb_substr($rest, mb_strlen($name), 1);
					if ($danach === '' || preg_match('/[\p{L}\p{N}_]/u', $danach) !== 1) {
						if (!in_array($id, $gefunden, true)) {
							$gefunden[] = $id;
						}
						break;
					}
				}
			}
			if (count($gefunden) >= self::MAX_ANTWORTER) {
				break;
			}
		}
		return $gefunden;
	}

	// ---------- Schreiben ----------

	/**
	 * Anlegen ($id null) oder ändern. Gibt den Agenten zurück oder einen Fehlercode.
	 *
	 * @param array<string, mixed> $d name, symbol, farbe, beschreibung, anweisung, werkzeuge (Liste), freigabe {alle, gruppen}, motor, ziel, vorgefertigt
	 * @return array<string, mixed>|string
	 */
	public function speichern(string $uid, ?int $id, array $d, bool $ausVerwaltung = false): array|string {
		$admin = $this->istAdmin($uid);
		$alt = null;
		if ($id !== null) {
			$alt = $this->holen($id);
			if ($alt === null || $id === self::ASSISTENT) {
				return 'nicht_gefunden';
			}
			if ($alt['vorgefertigt'] ? !$admin : $alt['besitzer'] !== $uid) {
				return 'nicht_erlaubt';
			}
			$vorgefertigt = $alt['vorgefertigt'];
		} else {
			$vorgefertigt = $admin && $ausVerwaltung;
			if (!$vorgefertigt && !$this->eigeneErlaubt()) {
				return 'nicht_erlaubt';
			}
		}

		$name = trim(preg_replace('/\s+/u', ' ', (string)($d['name'] ?? '')) ?? '');
		if ($name === '') {
			return 'name_fehlt';
		}
		if (mb_strlen($name) > self::MAX_NAME) {
			return 'zu_lang';
		}
		if (preg_match('/[@<>]/u', $name) === 1) {
			return 'name_zeichen';
		}
		// Gleiche Namen machen @-Erwähnungen mehrdeutig: nicht gleich wie ein Agent, den dieses Konto sieht, oder ein vorgefertigter
		$vergleich = $vorgefertigt ? array_merge($this->vorgefertigte(), array_filter([$this->assistent()])) : $this->sichtbar($uid);
		foreach ($vergleich as $a) {
			if ($a['id'] !== $id && mb_strtolower($a['name']) === mb_strtolower($name)) {
				return 'name_doppelt';
			}
		}
		$beschreibung = trim((string)($d['beschreibung'] ?? ''));
		$anweisung = trim((string)($d['anweisung'] ?? ''));
		if (mb_strlen($beschreibung) > self::MAX_BESCHREIBUNG || mb_strlen($anweisung) > self::MAX_ANWEISUNG) {
			return 'zu_lang';
		}
		$symbol = mb_substr(trim(str_replace(['<', '>', '&'], '', (string)($d['symbol'] ?? ''))), 0, 8);
		$farbe = in_array($d['farbe'] ?? '', self::FARBEN, true) ? (string)$d['farbe'] : 'blau';

		$werkzeuge = array_values(array_diff(array_intersect(array_keys(Werkzeuge::GRUPPEN), array_map('strval', (array)($d['werkzeuge'] ?? []))), ['internet']));
		if (!$vorgefertigt) {
			$werkzeuge = array_values(array_intersect($werkzeuge, $this->werkzeugeFuerEigene()));
		}
		// Internet: Stufe und Seiten; eigene Agenten höchstens bis zur Stufe, die der Administrator erlaubt
		$internet = isset(self::INTERNET[(string)($d['internet'] ?? '')]) ? (string)$d['internet'] : ($alt['internet'] ?? 'aus');
		$seiten = Netz::seitenListe(is_array($d['seiten'] ?? null) ? array_map('strval', $d['seiten']) : (string)($d['seiten'] ?? implode("\n", $alt['seiten'] ?? [])));
		if (!$vorgefertigt) {
			$internet = self::kleinere($internet, $this->internetFuerEigene());
		}
		if ($internet === 'liste' && $seiten === []) {
			return 'seiten_fehlen';
		}

		$freigabeEin = is_array($d['freigabe'] ?? null) ? $d['freigabe'] : [];
		$gruppen = array_values(array_unique(array_map('strval', (array)($freigabeEin['gruppen'] ?? []))));
		if ($vorgefertigt || $admin) {
			$gruppen = array_values(array_filter($gruppen, fn (string $g): bool => $this->gruppen->groupExists($g)));
		} elseif ($this->teilenErlaubt()) {
			$gruppen = array_values(array_intersect($gruppen, $this->gruppenVon($uid)));   // nur eigene Gruppen
		} else {
			$gruppen = [];
		}
		$freigabe = ['alle' => ($vorgefertigt || $admin) && !empty($freigabeEin['alle']), 'gruppen' => $gruppen];
		if ($vorgefertigt && !$freigabe['alle'] && $gruppen === [] && $alt === null && !array_key_exists('freigabe', $d)) {
			$freigabe['alle'] = true;
		}

		$motor = 'nextcloud';
		$ziel = '';
		if ($vorgefertigt && ($d['motor'] ?? '') === 'openclaw') {
			$ziel = trim((string)($d['ziel'] ?? ''));
			if (preg_match('#^openclaw([/:][A-Za-z0-9_-]{1,64})?$#', $ziel) !== 1) {
				return 'ziel';
			}
			$motor = 'openclaw';
			$werkzeuge = [];
			$internet = 'aus';
		}

		$jetzt = $this->zeit->getTime();
		$werte = [
			'name' => $name, 'symbol' => $symbol, 'farbe' => $farbe, 'beschreibung' => $beschreibung, 'anweisung' => $anweisung,
			'werkzeuge' => implode(',', $werkzeuge), 'freigabe' => json_encode($freigabe, JSON_UNESCAPED_UNICODE), 'motor' => $motor, 'ziel' => $ziel,
			'internet' => $internet, 'seiten' => implode("\n", $seiten),
		];
		$qb = $this->db->getQueryBuilder();
		if ($alt === null) {
			$qb->insert('hs_agenten');
			foreach ($werte + ['besitzer' => $vorgefertigt ? '' : $uid, 'erstellt' => $jetzt, 'geaendert' => $jetzt] as $spalte => $wert) {
				$qb->setValue($spalte, $qb->createNamedParameter($wert, is_int($wert) ? IQueryBuilder::PARAM_INT : IQueryBuilder::PARAM_STR));
			}
			$qb->setValue('vorgefertigt', $qb->createNamedParameter($vorgefertigt ? 1 : 0, IQueryBuilder::PARAM_INT));
			$qb->executeStatement();
			$id = $qb->getLastInsertId();
		} else {
			$qb->update('hs_agenten');
			foreach ($werte + ['geaendert' => $jetzt] as $spalte => $wert) {
				$qb->set($spalte, $qb->createNamedParameter($wert, is_int($wert) ? IQueryBuilder::PARAM_INT : IQueryBuilder::PARAM_STR));
			}
			$qb->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
			$qb->executeStatement();
		}
		return $this->holen((int)$id) ?? 'nicht_gefunden';
	}

	public function loeschen(string $uid, int $id): bool {
		$a = $this->holen($id);
		if ($a === null || $id === self::ASSISTENT || ($a['vorgefertigt'] ? !$this->istAdmin($uid) : $a['besitzer'] !== $uid)) {
			return false;
		}
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_agenten')->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		return $qb->executeStatement() > 0;
	}

	/** Wird ein Konto gelöscht, verschwinden seine eigenen Agenten (vorgefertigte bleiben) */
	public function loeschenVon(string $uid): void {
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_agenten')
			->where($qb->expr()->eq('besitzer', $qb->createNamedParameter($uid)))
			->andWhere($qb->expr()->eq('vorgefertigt', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT)));
		$qb->executeStatement();
	}

	/**
	 * Vorgefertigte Agenten für den Anfang anlegen (Vorlagen.php), für alle freigegeben. Nur, wenn es noch keine vorgefertigten gibt,
	 * außer $fehlende: dann jede Vorlage, deren Name noch fehlt.
	 *
	 * @return int Anzahl angelegter Agenten
	 */
	public function vorlagenAnlegen(string $sprache, bool $fehlende = false): int {
		$da = $this->vorgefertigte();
		if ($da !== [] && !$fehlende) {
			return 0;
		}
		$namen = array_map(static fn (array $a): string => mb_strtolower($a['name']), $da);
		$vorlagen = array_filter(array_map(static fn (array $a): string => $a['vorlage'], $da));
		$jetzt = $this->zeit->getTime();
		$n = 0;
		foreach (Vorlagen::fuer($sprache) as $v) {
			if (in_array(mb_strtolower($v['name']), $namen, true) || in_array($v['vorlage'], $vorlagen, true)) {
				continue;
			}
			$qb = $this->db->getQueryBuilder();
			$qb->insert('hs_agenten')->values([
				'besitzer' => $qb->createNamedParameter(''),
				'vorgefertigt' => $qb->createNamedParameter(1, IQueryBuilder::PARAM_INT),
				'name' => $qb->createNamedParameter($v['name']),
				'symbol' => $qb->createNamedParameter($v['symbol']),
				'farbe' => $qb->createNamedParameter($v['farbe']),
				'beschreibung' => $qb->createNamedParameter($v['beschreibung']),
				'anweisung' => $qb->createNamedParameter($v['anweisung']),
				'vorlage' => $qb->createNamedParameter($v['vorlage']),
				'werkzeuge' => $qb->createNamedParameter(implode(',', $v['werkzeuge'])),
				'freigabe' => $qb->createNamedParameter(json_encode(['alle' => true, 'gruppen' => []])),
				'motor' => $qb->createNamedParameter('nextcloud'),
				'ziel' => $qb->createNamedParameter(''),
				'erstellt' => $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT),
				'geaendert' => $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT),
			]);
			$qb->executeStatement();
			$n++;
		}
		return $n;
	}
}
