<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Http\Client\IClientService;
use OCP\IAppConfig;
use Psr\Log\LoggerInterface;

/**
 * Das Sprachmodell der Agenten (18.12.2026): eine OpenAI-kompatible Schnittstelle, bei uns LiteLLM (der einzige Pförtner vors LLM, mit
 * Budget je Firma). Die Agenten laufen nicht über OpenClaw, sondern direkt hier, damit ihre Werkzeuge mit den Rechten der fragenden
 * Person arbeiten (Werkzeuge.php) und kein Zugang mit vollen Rechten im Spiel ist. Gemessen auf probe: eine einfache Frage 0,9 s direkt,
 * 8,8 s über das Gateway von OpenClaw (großer Systemprompt).
 *
 * App-Einstellungen: agenten_url (z. B. http://10.17.12.12:4000/v1), agenten_key (geheim), agenten_modell (Vorgabe qwen4-35b-a3b),
 * agenten_denken ('' = Vorgabe des Modells, sonst low/high/xhigh).
 */
class Sprachmodell {
	public const MODELL_VORGABE = 'qwen4-35b-a3b';

	public function __construct(
		private IAppConfig $config,
		private IClientService $clients,
		private LoggerInterface $logger,
	) {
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
	 * @return array{content: string, tool_calls: list<array{id: string, name: string, arguments: string}>, usage: array<string, mixed>}
	 * @throws \RuntimeException
	 */
	public function runde(array $nachrichten, array $werkzeuge = [], bool $werkzeugeErlaubt = true, int $timeout = 300): array {
		if (!$this->konfiguriert()) {
			throw new \RuntimeException('Sprachmodell nicht eingerichtet');
		}
		$anfrage = ['model' => $this->modell(), 'messages' => $nachrichten, 'max_tokens' => 16384];
		if ($werkzeuge !== []) {
			$anfrage['tools'] = $werkzeuge;
			$anfrage['tool_choice'] = $werkzeugeErlaubt ? 'auto' : 'none';
		}
		if ($this->denken() !== '') {
			$anfrage['reasoning_effort'] = $this->denken();
		}
		try {
			$antwort = $this->clients->newClient()->post(self::basis($this->url()) . '/chat/completions', [
				'headers' => ['Authorization' => 'Bearer ' . $this->lesen('agenten_key'), 'Content-Type' => 'application/json'],
				'body' => json_encode($anfrage, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE),
				'timeout' => $timeout,
				'http_errors' => true,
				// LiteLLM liegt im eigenen Netz: die Adresse trägt der Administrator ein, nicht der Nutzer
				'nextcloud' => ['allow_local_address' => true],
			]);
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Sprachmodell nicht erreichbar: ' . $e->getMessage());
			throw new \RuntimeException('Sprachmodell nicht erreichbar', 0, $e);
		}
		$daten = json_decode((string)$antwort->getBody(), true);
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
