<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Http\Client\IClientService;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\Security\ICrypto;
use Psr\Log\LoggerInterface;

/**
 * Das Sprachmodell der Agenten (18.12.2026): eine OpenAI-kompatible Schnittstelle, bei uns LiteLLM (der einzige Pförtner vors LLM, mit
 * Budget je Firma). Die Agenten laufen nicht über OpenClaw, sondern direkt hier, damit ihre Werkzeuge mit den Rechten der fragenden
 * Person arbeiten (Werkzeuge.php) und kein Zugang mit vollen Rechten im Spiel ist (Tempo ist kein Grund: Nachmessung 18.12.2026, Median
 * 1,4 s direkt, 1,4 bis 2,2 s über das Gateway).
 *
 * Grenzen des Schlüssels (18.12.2026): LiteLLM begrenzt den Key je Mandant (Anfragen gleichzeitig und je Minute, litellm_key.sh). Antwortet
 * es mit 429 (oder 503, Modell beschäftigt), wartet runde() so lange, wie LiteLLM sagt (Retry-After, sonst 2, 4, 8 … s), höchstens 60 s
 * insgesamt, und versucht es erneut. Erst dann gilt die Antwort als gescheitert. Vorher brach ein Agent beim ersten 429 ab.
 *
 * App-Einstellungen: agenten_url (z. B. http://10.17.12.12:4000/v1), agenten_key (geheim), agenten_modell (Vorgabe qwen4-35b-a3b),
 * agenten_denken ('' = Vorgabe des Modells, sonst low/high/xhigh).
 *
 * Eigener Schlüssel je Konto (0.12.0, 19.12.2026, Matthias: „Es wäre praktisch, wenn sie in lightmeup einen eigenen Api-Token hätte“):
 * Hat ein Konto einen eigenen LiteLLM-Key (Nutzer-Einstellung heimstart/llm_key, mit dem Schlüssel der Nextcloud verschlüsselt; eingetragen
 * mit `occ heimstart:konto-schluessel`), laufen seine Agenten, Erklärungen und Aufgaben damit. So zeigt LiteLLM den Verbrauch je Person
 * und kann sie einzeln begrenzen oder sperren. Ohne eigenen Schlüssel gilt agenten_key.
 */
class Sprachmodell {
	public const MODELL_VORGABE = 'qwen4-35b-a3b';
	/** So lange wartet eine Runde insgesamt höchstens auf einen freien Platz (429/503), in Sekunden */
	private const MAX_WARTEN = 60;

	public function __construct(
		private IAppConfig $config,
		private IClientService $clients,
		private LoggerInterface $logger,
		private IConfig $nutzerConfig,
		private ICrypto $crypto,
		private Nutzung $nutzung,
	) {
	}

	/** Eigener Schlüssel des Kontos, sonst '' (auch wenn er sich nicht entschlüsseln lässt, etwa nach einem neuen secret) */
	public function kontoKey(?string $uid): string {
		if ($uid === null || $uid === '') {
			return '';
		}
		$roh = $this->nutzerConfig->getUserValue($uid, Application::APP_ID, 'llm_key', '');
		if ($roh === '') {
			return '';
		}
		try {
			return trim($this->crypto->decrypt($roh));
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: eigener Schlüssel von ' . $uid . ' lässt sich nicht entschlüsseln, nehme den der Cloud');
			return '';
		}
	}

	public function kontoKeySetzen(string $uid, string $key): void {
		$this->nutzerConfig->setUserValue($uid, Application::APP_ID, 'llm_key', $this->crypto->encrypt($key));
	}

	public function kontoKeyLoeschen(string $uid): void {
		$this->nutzerConfig->deleteUserValue($uid, Application::APP_ID, 'llm_key');
	}

	private function lesen(string $schluessel, string $vorgabe = ''): string {
		try {
			return trim($this->config->getValueString(Application::APP_ID, $schluessel, $vorgabe));
		} catch (\Throwable $e) {
			return $vorgabe;
		}
	}

	public function url(): string {
		return rtrim($this->lesen('agenten_url'), '/');
	}

	public function keyGesetzt(): bool {
		return $this->lesen('agenten_key') !== '';
	}

	public function konfiguriert(): bool {
		return $this->url() !== '' && $this->keyGesetzt();
	}

	public function modell(): string {
		return $this->lesen('agenten_modell') ?: self::MODELL_VORGABE;
	}

	public function denken(): string {
		$d = $this->lesen('agenten_denken');
		return in_array($d, ['low', 'medium', 'high', 'xhigh'], true) ? $d : '';
	}

	/** Wartezeit aus Retry-After (Sekunden), sonst 2, 4, 8, 16 s; immer 1 bis 30 s */
	private static function warteZeit(string $retryAfter, int $versuch): int {
		$retryAfter = trim($retryAfter);
		if ($retryAfter !== '' && ctype_digit($retryAfter)) {
			return max(1, min(30, (int)$retryAfter));
		}
		return min(16, 2 ** $versuch);
	}

	/** Basis der Schnittstelle mit /v1 (LiteLLM, Ollama, vLLM …) */
	private static function basis(string $url): string {
		$url = rtrim($url, '/');
		return str_ends_with($url, '/v1') ? $url : $url . '/v1';
	}

	/**
	 * Eine Runde mit dem Modell.
	 *
	 * @param list<array<string, mixed>> $nachrichten im OpenAI-Format
	 * @param list<array<string, mixed>> $werkzeuge Werkzeug-Beschreibungen (leer = keine)
	 * @param ?float $temperatur null = Vorgabe des Modells; niedriger für kurze, sprachtreue Texte (Entwurf, Erklärungen)
	 * @param ?string $konto für wen die Anfrage läuft: dessen eigener Schlüssel, wenn er einen hat (0.12.0)
	 * @return array{content: string, tool_calls: list<array{id: string, name: string, arguments: string}>, usage: array<string, mixed>}
	 * @throws \RuntimeException
	 */
	public function runde(array $nachrichten, array $werkzeuge = [], bool $werkzeugeErlaubt = true, int $timeout = 300, ?string $denken = null, int $maxTokens = 16384, ?float $temperatur = null, ?string $konto = null): array {
		if (!$this->konfiguriert()) {
			throw new \RuntimeException('Sprachmodell nicht eingerichtet');
		}
		$key = $this->kontoKey($konto) ?: $this->lesen('agenten_key');
		$anfrage = ['model' => $this->modell(), 'messages' => $nachrichten, 'max_tokens' => $maxTokens];
		if ($werkzeuge !== []) {
			$anfrage['tools'] = $werkzeuge;
			$anfrage['tool_choice'] = $werkzeugeErlaubt ? 'auto' : 'none';
		}
		if ($temperatur !== null) {
			$anfrage['temperature'] = $temperatur;
		}
		$stufe = $denken ?? $this->denken();
		if ($stufe !== '') {
			$anfrage['reasoning_effort'] = $stufe;
		}
		$koerper = json_encode($anfrage, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
		$gewartet = 0;
		for ($versuch = 1; ; $versuch++) {
			try {
				$antwort = $this->clients->newClient()->post(self::basis($this->url()) . '/chat/completions', [
					'headers' => ['Authorization' => 'Bearer ' . $key, 'Content-Type' => 'application/json'],
					'body' => $koerper,
					'timeout' => $timeout,
					'http_errors' => false,
					// LiteLLM liegt im eigenen Netz: die Adresse trägt der Administrator ein, nicht der Nutzer
					'nextcloud' => ['allow_local_address' => true],
				]);
			} catch (\Throwable $e) {
				$this->logger->warning('heimstart: Sprachmodell nicht erreichbar: ' . $e->getMessage());
				throw new \RuntimeException('Sprachmodell nicht erreichbar', 0, $e);
			}
			$code = $antwort->getStatusCode();
			if ($code === 429 || $code === 503) {
				$warten = self::warteZeit((string)$antwort->getHeader('Retry-After'), $versuch);
				if ($gewartet + $warten <= self::MAX_WARTEN) {
					$this->logger->info('heimstart: Sprachmodell meldet ' . $code . ', warte ' . $warten . ' s (Versuch ' . $versuch . ')');
					sleep($warten);
					$gewartet += $warten;
					continue;
				}
				$this->logger->warning('heimstart: Sprachmodell meldet nach ' . $gewartet . ' s Warten noch immer ' . $code);
				throw new \RuntimeException('Sprachmodell ausgelastet (' . $code . ')');
			}
			if ($code === 400 && $denken !== null && isset($anfrage['reasoning_effort'])) {
				// Ein Modell ohne Denkstufen lehnt die eigene Vorgabe ab (z. B. 'low' für den Erklär-Chat): ohne sie noch einmal
				unset($anfrage['reasoning_effort']);
				$koerper = json_encode($anfrage, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
				continue;
			}
			if ($code < 200 || $code >= 300) {
				$this->logger->warning('heimstart: Sprachmodell antwortet ' . $code . ': ' . mb_substr((string)$antwort->getBody(), 0, 300));
				throw new \RuntimeException('Sprachmodell antwortet ' . $code);
			}
			break;
		}
		$daten = json_decode((string)$antwort->getBody(), true);
		// Für die Kontenübersicht (0.13.0): Anfrage und Tokens dem Konto zuschreiben, für das sie lief
		if ($konto !== null && $konto !== '') {
			$verbrauch = is_array($daten['usage'] ?? null) ? $daten['usage'] : [];
			$this->nutzung->zaehlen($konto, 0, (int)($verbrauch['prompt_tokens'] ?? 0), (int)($verbrauch['completion_tokens'] ?? 0));   // nur Tokens; die Anfrage zählt Agentenlauf
		}
		$nachricht = $daten['choices'][0]['message'] ?? null;
		if (!is_array($nachricht)) {
			throw new \RuntimeException('Antwort des Sprachmodells ohne Nachricht');
		}
		$aufrufe = [];
		foreach ((array)($nachricht['tool_calls'] ?? []) as $i => $tc) {
			if (!is_array($tc) || !isset($tc['function']['name'])) {
				continue;
			}
			$aufrufe[] = [
				'id' => (string)($tc['id'] ?? ('aufruf_' . $i)),
				'name' => (string)$tc['function']['name'],
				'arguments' => is_string($tc['function']['arguments'] ?? null) ? $tc['function']['arguments'] : json_encode($tc['function']['arguments'] ?? new \stdClass()),
			];
		}
		return [
			'content' => trim((string)($nachricht['content'] ?? '')),
			'tool_calls' => $aufrufe,
			'usage' => is_array($daten['usage'] ?? null) ? $daten['usage'] : [],
		];
	}

	/**
	 * Für die Verwaltungsseite: erreicht Nextcloud das Sprachmodell mit diesem Schlüssel, und welche Modelle gibt es?
	 *
	 * @return array{ergebnis: string, modelle: list<string>}
	 */
	public function pruefen(string $url, string $key): array {
		try {
			$antwort = $this->clients->newClient()->get(self::basis($url) . '/models', [
				'headers' => ['Authorization' => 'Bearer ' . $key],
				'timeout' => 10,
				'http_errors' => false,
				'nextcloud' => ['allow_local_address' => true],
			]);
		} catch (\Throwable $e) {
			return ['ergebnis' => 'nicht_erreichbar', 'modelle' => []];
		}
		$code = $antwort->getStatusCode();
		if ($code === 401 || $code === 403) {
			return ['ergebnis' => 'token', 'modelle' => []];
		}
		if ($code !== 200) {
			return ['ergebnis' => 'fehler', 'modelle' => []];
		}
		$daten = json_decode((string)$antwort->getBody(), true);
		$modelle = [];
		foreach ((array)($daten['data'] ?? []) as $m) {
			if (is_array($m) && isset($m['id']) && is_string($m['id'])) {
				$modelle[] = $m['id'];
			}
		}
		sort($modelle);
		return ['ergebnis' => 'ok', 'modelle' => $modelle];
	}

	/** Schlüssel für pruefen(), wenn das Feld leer bleibt */
	public function gespeicherterKey(): string {
		return $this->lesen('agenten_key');
	}
}
