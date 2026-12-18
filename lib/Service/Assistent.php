<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Http\Client\IClientService;
use OCP\IAppConfig;
use Psr\Log\LoggerInterface;

/**
 * Die Verbindung zum Assistenten (OpenClaw) für den KI-Chat in der Kopfleiste (17.12.2026): ein POST an die OpenAI-kompatible
 * Schnittstelle des Gateways (`/v1/chat/completions`), die dort eingeschaltet sein muss (assistent/konfig.py). Das Feld `user` wählt die
 * Sitzung; jedes Gespräch hat seine eigene und der Assistent erinnert sich darin an den Verlauf. Es ist derselbe Assistent mit denselben
 * Werkzeugen wie in Talk, nur ein anderer Zugang.
 *
 * Einstellungen (App-Einstellungen heimstart): chat_url (Vorgabe leer = aus), chat_token (Gateway-Token, geheim), chat_agent
 * (Vorgabe openclaw/default). Das Token gilt beim Gateway als Zugang mit vollen Rechten: nur Adressen im eigenen Netz eintragen.
 */
class Assistent {
	public function __construct(
		private IAppConfig $config,
		private IClientService $clients,
		private LoggerInterface $logger,
	) {
	}

	public function url(): string {
		return rtrim($this->lesen('chat_url'), '/');
	}

	public function tokenGesetzt(): bool {
		return $this->lesen('chat_token') !== '';
	}

	public function konfiguriert(): bool {
		return $this->url() !== '' && $this->tokenGesetzt();
	}

	private function lesen(string $schluessel): string {
		try {
			return trim($this->config->getValueString(Application::APP_ID, $schluessel, ''));
		} catch (\Throwable $e) {
			return '';
		}
	}

	/**
	 * @param string $sitzung Kennung der Sitzung beim Assistenten (je Gespräch eine)
	 * @param string $ziel Agent im Gateway (openclaw/<id>, seit 0.9.0 für vorgefertigte Agenten mit Unterbau OpenClaw); leer = Standard
	 * @throws SitzungArchiviert wenn der Assistent die Sitzung inzwischen archiviert hat (dann mit neuer Sitzung wiederholen)
	 * @throws \RuntimeException bei allen anderen Fehlern (Text ist nicht für den Nutzer bestimmt)
	 */
	public function fragen(string $konto, string $sitzung, string $text, string $ziel = ''): string {
		if (!$this->konfiguriert()) {
			throw new \RuntimeException('Assistent nicht eingerichtet');
		}
		$agent = $ziel !== '' ? $ziel : ($this->lesen('chat_agent') ?: 'openclaw/default');
		try {
			$antwort = $this->clients->newClient()->post($this->url() . '/v1/chat/completions', [
				'headers' => ['Authorization' => 'Bearer ' . $this->lesen('chat_token'), 'Content-Type' => 'application/json'],
				'body' => json_encode([
					'model' => $agent,
					// eine Sitzung je Gespräch und Agent (der Standard behält die Form von 0.8, damit laufende Gespräche weitergehen)
					'user' => 'heimstart:' . $konto . ':' . $sitzung . ($ziel !== '' ? ':' . $ziel : ''),
					'messages' => [['role' => 'user', 'content' => $text]],
				], JSON_UNESCAPED_UNICODE),
				'timeout' => 640,
				'http_errors' => true,
				// Der Assistent liegt im eigenen Netz (Container oder LXC): die Adresse trägt der Administrator ein, nicht der Nutzer
				'nextcloud' => ['allow_local_address' => true],
			]);
		} catch (\Throwable $e) {
			if (method_exists($e, 'getResponse') && $e->getResponse() !== null && $e->getResponse()->getStatusCode() === 409) {
				throw new SitzungArchiviert();
			}
			$this->logger->warning('heimstart: Assistent nicht erreichbar: ' . $e->getMessage());
			throw new \RuntimeException('Assistent nicht erreichbar', 0, $e);
		}
		$daten = json_decode((string)$antwort->getBody(), true);
		$inhalt = $daten['choices'][0]['message']['content'] ?? null;
		if (!is_string($inhalt)) {
			throw new \RuntimeException('Antwort des Assistenten ohne Text');
		}
		return trim($inhalt);
	}

	/**
	 * Für die Verwaltungsseite (Agenten mit Unterbau OpenClaw): welche Agenten das Gateway anbietet (openclaw/<id>).
	 *
	 * @return list<string>
	 */
	public function ziele(): array {
		if (!$this->konfiguriert()) {
			return [];
		}
		try {
			$antwort = $this->clients->newClient()->get($this->url() . '/v1/models', [
				'headers' => ['Authorization' => 'Bearer ' . $this->lesen('chat_token')],
				'timeout' => 10,
				'http_errors' => false,
				'nextcloud' => ['allow_local_address' => true],
			]);
		} catch (\Throwable $e) {
			return [];
		}
		$daten = json_decode((string)$antwort->getBody(), true);
		$ziele = [];
		foreach ((array)($daten['data'] ?? []) as $m) {
			if (is_array($m) && is_string($m['id'] ?? null) && preg_match('#^openclaw([/:][A-Za-z0-9_-]{1,64})?$#', $m['id']) === 1) {
				$ziele[] = $m['id'];
			}
		}
		return $ziele;
	}

	/** Für die Verwaltungsseite: erreicht Nextcloud den Assistenten mit diesem Token? */
	public function pruefen(string $url, string $token): string {
		try {
			$antwort = $this->clients->newClient()->get(rtrim($url, '/') . '/v1/models', [
				'headers' => ['Authorization' => 'Bearer ' . $token],
				'timeout' => 10,
				'http_errors' => false,
				'nextcloud' => ['allow_local_address' => true],
			]);
		} catch (\Throwable $e) {
			return 'nicht_erreichbar';
		}
		return match ($antwort->getStatusCode()) {
			200 => 'ok',
			401, 403 => 'token',
			404 => 'schnittstelle_aus',
			default => 'fehler',
		};
	}
}
