<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\Service\Aufgaben;
use OCA\Heimstart\Service\Aufgabenlauf;
use OCA\Heimstart\Service\Agenten;
use OCA\Heimstart\Service\Chats;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\UserRateLimit;
use OCP\AppFramework\Http\DataResponse;
use OCP\IRequest;
use OCP\IUserSession;

/**
 * Wiederkehrende Aufgaben im Chat-Fenster (0.11.0, 19.12.2026): Liste, anlegen, ändern, pausieren, löschen und „Jetzt ausführen“.
 * Jedes Konto sieht und ändert nur seine eigenen Aufgaben. Gelöscht wird nur die Aufgabe; ihr Gespräch mit den Ergebnissen bleibt (ein leeres nicht).
 */
class AufgabenController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private Aufgaben $aufgaben,
		private Aufgabenlauf $lauf,
		private Agenten $agenten,
		private Chats $chats,
		private IUserSession $session,
	) {
		parent::__construct($appName, $request);
	}

	private function uid(): ?string {
		return $this->session->getUser()?->getUID();
	}

	/** Für die Oberfläche (ohne Konto und interne Angaben) */
	private function zeigen(array $a): array {
		unset($a['uid']);
		return $a;
	}

	#[NoAdminRequired]
	public function liste(): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		return new DataResponse(['aufgaben' => array_map(fn (array $a): array => $this->zeigen($a), $this->aufgaben->liste($uid)), 'max' => $this->aufgaben->max()]);
	}

	#[NoAdminRequired]
	#[UserRateLimit(limit: 30, period: 600)]
	public function anlegen(array $aufgabe = []): DataResponse {
		$uid = $this->uid();
		if ($uid === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		$agent = $this->agenten->fuer($uid, (int)($aufgabe['agent'] ?? -1));
		$id = $agent === null ? 'agent' : $this->lauf->anlegen($uid, $agent, $aufgabe);
		if (is_string($id)) {
			return new DataResponse(['fehler' => $id], $id === 'grenze' || $id === 'aus' ? Http::STATUS_CONFLICT : Http::STATUS_BAD_REQUEST);
		}
		return new DataResponse(['aufgabe' => $this->zeigen((array)$this->aufgaben->holen($uid, $id))]);
	}

	#[NoAdminRequired]
	#[UserRateLimit(limit: 60, period: 600)]
	public function aendern(int $id, array $aufgabe = []): DataResponse {
		$uid = $this->uid();
		$alt = $uid === null ? null : $this->aufgaben->holen($uid, $id);
		if ($uid === null || $alt === null) {
			return new DataResponse(['fehler' => 'nicht_gefunden'], Http::STATUS_NOT_FOUND);
		}
		$agent = $this->agenten->fuer($uid, (int)($aufgabe['agent'] ?? $alt['agent']));
		if ($agent === null || $agent['motor'] !== 'nextcloud') {
			return new DataResponse(['fehler' => 'agent'], Http::STATUS_BAD_REQUEST);
		}
		$ergebnis = $this->aufgaben->aendern($uid, $id, $agent['id'], $aufgabe);
		if (is_string($ergebnis)) {
			return new DataResponse(['fehler' => $ergebnis], Http::STATUS_BAD_REQUEST);
		}
		if ($ergebnis['chat'] !== null) {
			$this->chats->agentSetzen($uid, $ergebnis['chat'], $agent['id']);
		}
		return new DataResponse(['aufgabe' => $this->zeigen($ergebnis)]);
	}

	#[NoAdminRequired]
	#[UserRateLimit(limit: 60, period: 600)]
	public function aktiv(int $id, bool $an): DataResponse {
		$uid = $this->uid();
		if ($uid === null || !$this->aufgaben->aktivSetzen($uid, $id, $an)) {
			return new DataResponse(['fehler' => 'nicht_gefunden'], Http::STATUS_NOT_FOUND);
		}
		return new DataResponse(['aufgabe' => $this->zeigen((array)$this->aufgaben->holen($uid, $id))]);
	}

	#[NoAdminRequired]
	#[UserRateLimit(limit: 30, period: 600)]
	public function loeschen(int $id): DataResponse {
		$uid = $this->uid();
		$a = $uid === null ? null : $this->aufgaben->holen($uid, $id);
		if ($uid === null || $a === null || !$this->aufgaben->loeschen($uid, $id)) {
			return new DataResponse(['fehler' => 'nicht_gefunden'], Http::STATUS_NOT_FOUND);
		}
		// Ein Gespräch ohne Ergebnis braucht niemand mehr; eines mit Ergebnissen bleibt
		if ($a['chat'] !== null && $this->chats->holen($uid, $a['chat']) !== null && $this->chats->anzahlNachrichten($a['chat']) === 0) {
			$this->chats->loeschen($uid, $a['chat']);
		}
		return new DataResponse(['ok' => true]);
	}

	/**
	 * Jetzt ausführen (zum Ausprobieren): läuft in dieser Anfrage wie eine Antwort im Chat und ändert den nächsten Termin nicht. Bricht die
	 * Verbindung ab, läuft es weiter (die Oberfläche fragt das Gespräch ab).
	 */
	#[NoAdminRequired]
	#[UserRateLimit(limit: 10, period: 600)]
	public function jetzt(int $id): DataResponse {
		$uid = $this->uid();
		$a = $uid === null ? null : $this->aufgaben->holen($uid, $id);
		if ($uid === null || $a === null) {
			return new DataResponse(['fehler' => 'nicht_gefunden'], Http::STATUS_NOT_FOUND);
		}
		if (!$this->aufgaben->sperren($id)) {
			return new DataResponse(['fehler' => 'laeuft'], Http::STATUS_CONFLICT);
		}
		ignore_user_abort(true);
		@set_time_limit(60 + 680);
		try {
			$status = $this->lauf->ausfuehren($a, false);
		} finally {
			$this->aufgaben->freigeben($id);
		}
		$a = $this->aufgaben->holen($uid, $id);
		$chat = $a !== null && $a['chat'] !== null ? $this->chats->holen($uid, $a['chat']) : null;
		return new DataResponse(['status' => $status, 'aufgabe' => $a !== null ? $this->zeigen($a) : null, 'chat' => $chat !== null ? $chat['id'] : null],
			$status === 'besetzt' ? Http::STATUS_CONFLICT : Http::STATUS_OK);
	}
}
