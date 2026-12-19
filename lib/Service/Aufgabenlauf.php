<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Notification\Notifier;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IURLGenerator;
use OCP\IUserManager;
use OCP\IUserSession;
use OCP\Notification\IManager as IBenachrichtigungen;
use Psr\Log\LoggerInterface;

/**
 * Ein Lauf einer wiederkehrenden Aufgabe (0.11.0, 19.12.2026): zur eingestellten Zeit (BackgroundJob/Aufgaben.php) oder auf „Jetzt ausführen“.
 *
 * - Im Gespräch der Aufgabe erscheint der Text der Aufgabe als Nachricht der Person (gekennzeichnet), darunter die Antwort des Agenten. Fehlt
 *   das Gespräch (gelöscht), entsteht ein neues.
 * - Der Agent arbeitet wie im Chat mit den Rechten der Person, aber nur mit seinen festen Rechten: Rechte, die die Person in einem Gespräch
 *   erlaubt hat, gelten nicht, und anfragen kann er nichts (es ist niemand da). Datei-Änderungen bleiben Vorschläge zum Bestätigen.
 * - Er sieht nur sein letztes Ergebnis dieser Aufgabe (damit er Neues statt Wiederholungen berichtet), nicht das übrige Gespräch. Enthielt
 *   das letzte Ergebnis Daten aus der Cloud, sieht er es nicht: sonst sperrte der strenge Schutz das Internet für alle weiteren Läufe.
 * - Danach: Punkt „ungelesen“ am Gespräch und eine Benachrichtigung. Nach drei Fehlschlägen in Folge pausiert die Aufgabe (Aufgaben::ergebnis).
 */
class Aufgabenlauf {
	public function __construct(
		private Aufgaben $aufgaben,
		private Chats $chats,
		private Agenten $agenten,
		private Agentenlauf $lauf,
		private Sprachmodell $modell,
		private IUserManager $nutzer,
		private IUserSession $session,
		private IBenachrichtigungen $benachrichtigungen,
		private IURLGenerator $urls,
		private ITimeFactory $zeit,
		private LoggerInterface $logger,
	) {
	}

	/**
	 * @param array<string, mixed> $a die Aufgabe (Aufgaben::holen), schon gesperrt
	 * @param bool $melden Punkt „ungelesen“ und Benachrichtigung (nicht bei „Jetzt ausführen“: da schaut die Person gerade zu)
	 * @return string ok, fehler, besetzt (im Gespräch läuft gerade eine Antwort), agent_fehlt, nutzer_aus, nicht_eingerichtet
	 */
	public function ausfuehren(array $a, bool $melden = true): string {
		$uid = $a['uid'];
		$person = $this->nutzer->get($uid);
		if ($person === null || !$person->isEnabled()) {
			return 'nutzer_aus';
		}
		if (!$this->modell->konfiguriert()) {
			$this->aufgaben->ergebnis($a['id'], 'nicht_eingerichtet', true);
			return 'nicht_eingerichtet';
		}
		$sichtbar = $this->agenten->sichtbar($uid);
		$agent = $this->agenten->fuer($uid, $a['agent'], $sichtbar);
		if ($agent === null || $agent['motor'] !== 'nextcloud') {
			$chatId = $this->chatFuer($a, null);
			if ($this->aufgaben->ergebnis($a['id'], 'agent_fehlt', false, true) && $melden) {
				$this->benachrichtigen($uid, $chatId, 'aufgabe_pausiert', $a['titel'], '', 'agent');
			}
			return 'agent_fehlt';
		}
		$chatId = $this->chatFuer($a, $agent['id']);
		if ($this->chats->antwortLaeuft($chatId)) {
			return 'besetzt';
		}

		// Das letzte Ergebnis dieser Aufgabe als Gedächtnis, wenn es keine Daten aus der Cloud enthielt
		$verlauf = [];
		$bekannt = [];
		$vorher = $this->chats->nachrichten($chatId);
		for ($i = count($vorher) - 1; $i >= 0; $i--) {
			$n = $vorher[$i];
			$kx = is_array($n['kontext'] ?? null) ? $n['kontext'] : [];
			if ($n['rolle'] === 'assistant' && $n['status'] === 'fertig' && $n['text'] !== '' && (int)($kx['aufgabe'] ?? 0) === $a['id']) {
				if (empty($kx['privat']) && (int)($n['agent'] ?? 0) === $agent['id']) {
					$verlauf = [['rolle' => 'user', 'text' => $a['text'], 'agent' => null],
						['rolle' => 'assistant', 'text' => $n['text'], 'agent' => $agent['id'], 'netz' => !empty($kx['netz'])]];
					$bekannt = array_map('strval', (array)($kx['urls'] ?? []));
				}
				break;
			}
		}

		$this->chats->nachrichtAnlegen($chatId, 'user', $a['text'], 'fertig', ['aufgabe' => $a['id'], 'titel' => $a['titel']]);
		$platz = $this->chats->nachrichtAnlegen($chatId, 'assistant', '', 'laeuft', null, $agent['id']);
		$chat = $this->chats->holen($uid, $chatId);
		$this->chats->beruehren($chatId, $chat !== null && $chat['titel'] === '' ? $a['titel'] : null);
		$this->chats->agentSetzen($uid, $chatId, $agent['id']);

		$namen = [];
		foreach ($sichtbar as $x) {
			$namen[$x['id']] = $x['name'];
		}
		$frage = '[Scheduled run of the recurring task “' . $a['titel'] . '” (' . $this->rhythmusText($a) . '). The user is not present right now: '
			. 'do not ask questions, do the task completely and write the result so that they can read it later.'
			. ($verlauf !== [] ? ' Above is your result from the previous run: report what is new since then and do not repeat the same items unless something changed.' : '')
			. " The task:]\n" . $a['text'];

		// Im Hintergrund gibt es keine Sitzung: für Werkzeuge, die nach dem angemeldeten Konto fragen, die Person vorübergehend setzen
		// (Kontakte holt Werkzeuge im Hintergrund trotzdem selbst je Konto, siehe kontakteSuchen)
		$gesetzt = false;
		if ($this->session->getUser() === null) {
			$this->session->setVolatileActiveUser($person);
			$gesetzt = true;
		}
		try {
			$ergebnis = $this->lauf->antworten($uid, $agent, $verlauf, $namen, $frage, '', $chatId, $platz, $a['text'], $bekannt, $a['privat'], true);
			$meta = array_filter(['werkzeuge' => $ergebnis['spur'], 'urls' => $ergebnis['urls'], 'privat' => $ergebnis['privat'], 'netz' => $ergebnis['netz']]);
			$this->chats->nachrichtSetzen($platz, $ergebnis['text'], 'fertig', $meta + ['aufgabe' => $a['id']]);
			$this->aufgaben->ergebnis($a['id'], 'ok', true);
			if ($melden) {
				$this->chats->ungelesenSetzen($chatId, true);
				$this->benachrichtigen($uid, $chatId, 'aufgabe_fertig', $a['titel'], $agent['name']);
			}
			return 'ok';
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: wiederkehrende Aufgabe ' . $a['id'] . ' gescheitert: ' . $e->getMessage());
			$this->chats->nachrichtSetzen($platz, '', 'fehler', ['aufgabe' => $a['id']]);
			$pausiert = $this->aufgaben->ergebnis($a['id'], 'fehler', false);
			if ($melden) {
				$this->chats->ungelesenSetzen($chatId, true);
				$this->benachrichtigen($uid, $chatId, $pausiert ? 'aufgabe_pausiert' : 'aufgabe_fehler', $a['titel'], $agent['name'], 'fehler');
			}
			return 'fehler';
		} finally {
			if ($gesetzt) {
				$this->session->setVolatileActiveUser(null);
			}
		}
	}

	/**
	 * Eine Aufgabe anlegen, mit ihrem eigenen Gespräch (gleich, damit „Jetzt ausführen“ und der Link der Benachrichtigung ein Ziel haben).
	 *
	 * @param array<string, mixed> $agent sichtbarer Agent (Agenten::fuer)
	 * @param array<string, mixed> $d titel, text, rhythmus, tag, zeit
	 * @return int|string Kennung oder Fehler (agent, aus, grenze, text_fehlt, zu_lang, rhythmus, tag, zeit)
	 */
	public function anlegen(string $uid, array $agent, array $d, bool $privat = false): int|string {
		if ($agent['motor'] !== 'nextcloud') {
			return 'agent';
		}
		if (!$this->aufgaben->an()) {
			return 'aus';
		}
		if ($this->aufgaben->anzahl($uid) >= $this->aufgaben->max()) {
			return 'grenze';
		}
		$p = Aufgaben::pruefen($d);
		if (is_string($p)) {
			return $p;
		}
		$chatId = $this->chats->neu($uid, $agent['id']);
		$this->chats->beruehren($chatId, $p['titel']);
		$id = $this->aufgaben->anlegen($uid, $agent['id'], $chatId, $p, $privat);
		if (is_string($id)) {
			$this->chats->loeschen($uid, $chatId);
		}
		return $id;
	}

	/** Das Gespräch der Aufgabe; gibt es keines (mehr), ein neues */
	private function chatFuer(array $a, ?int $agent): int {
		if ($a['chat'] !== null && $this->chats->holen($a['uid'], $a['chat']) !== null) {
			return $a['chat'];
		}
		$id = $this->chats->neu($a['uid'], $agent);
		$this->chats->beruehren($id, $a['titel']);
		$this->aufgaben->chatSetzen($a['id'], $id);
		return $id;
	}

	/** Für den Agenten (englisch, wie seine übrigen Hinweise) */
	private function rhythmusText(array $a): string {
		$tage = [1 => 'Monday', 2 => 'Tuesday', 3 => 'Wednesday', 4 => 'Thursday', 5 => 'Friday', 6 => 'Saturday', 7 => 'Sunday'];
		return match ($a['rhythmus']) {
			'werktags' => 'every weekday at ' . $a['zeit'],
			'woechentlich' => 'every ' . ($tage[$a['tag']] ?? '') . ' at ' . $a['zeit'],
			'monatlich' => 'on day ' . $a['tag'] . ' of every month at ' . $a['zeit'],
			default => 'every day at ' . $a['zeit'],
		};
	}

	/** Eine Benachrichtigung je Gespräch: die alte fällt weg, wenn eine neue kommt */
	private function benachrichtigen(string $uid, int $chatId, string $art, string $titel, string $agent, string $grund = ''): void {
		try {
			$alt = $this->benachrichtigungen->createNotification();
			$alt->setApp(Application::APP_ID)->setUser($uid)->setObject('chat', (string)$chatId);
			$this->benachrichtigungen->markProcessed($alt);
			$n = $this->benachrichtigungen->createNotification();
			$n->setApp(Application::APP_ID)
				->setUser($uid)
				->setDateTime(new \DateTime('@' . $this->zeit->getTime()))
				->setObject('chat', (string)$chatId)
				->setSubject($art, array_filter(['titel' => mb_substr($titel, 0, 80), 'agent' => mb_substr($agent, 0, 60), 'grund' => $grund]))
				->setLink(Notifier::link($this->urls, $chatId));
			$this->benachrichtigungen->notify($n);
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Benachrichtigung zur Aufgabe nicht möglich: ' . $e->getMessage());
		}
	}

	/** Beim Öffnen des Gesprächs: Benachrichtigungen dazu sind erledigt */
	public function gesehen(string $uid, int $chatId): void {
		try {
			$alt = $this->benachrichtigungen->createNotification();
			$alt->setApp(Application::APP_ID)->setUser($uid)->setObject('chat', (string)$chatId);
			$this->benachrichtigungen->markProcessed($alt);
		} catch (\Throwable $e) {
			// ohne Benachrichtigungen
		}
	}
}
