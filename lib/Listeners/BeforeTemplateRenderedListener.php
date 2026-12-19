<?php

declare(strict_types=1);

namespace OCA\Heimstart\Listeners;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Agenten;
use OCA\Heimstart\Service\Assistent;
use OCA\Heimstart\Service\Chats;
use OCA\Heimstart\Service\Freigabe;
use OCA\Heimstart\Service\Marke;
use OCA\Heimstart\Service\Sprachmodell;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\App\IAppManager;
use OCP\IAppConfig;
use OCP\IConfig;
use OCP\IGroupManager;
use OCP\IInitialStateService;
use OCP\IRequest;
use OCP\ISession;
use OCP\IURLGenerator;
use OCP\IUserSession;
use OCP\Server;
use OCP\Util;

/**
 * Hängt Skript und Stil nur auf der Dashboard-Seite ein.
 *
 * Wichtig: Util::addScript (nicht addHeader). Nur so setzt Nextcloud den Einmal-Schlüssel
 * (nonce), den die Sicherheitsregel (CSP) für Skripte verlangt. Die Version in der Adresse
 * (?v=...) erhöht theme.sh bei jedem Lauf, dann lädt der Browser neu.
 */
class BeforeTemplateRenderedListener implements IEventListener {
	public function handle(Event $event): void {
		// Name und Logo der Firma (0.13.0) auf jeder Seite, auch auf der Anmeldeseite (dort feuert Nextcloud ein eigenes Ereignis)
		if ($event instanceof BeforeLoginTemplateRenderedEvent) {
			$this->markeEinbinden();
			return;
		}
		if (!$event instanceof BeforeTemplateRenderedEvent) {
			return;
		}
		$this->markeEinbinden();
		$this->chatEinbinden($event);
		if ($event->getResponse()->getApp() !== 'dashboard') {
			return;
		}

		// Startseite: Begrüßung, Assistent in der Mitte, darunter die Apps (Kalender, Talk, Dateien …)
		Util::addStyle(Application::APP_ID, 'apps');
		// Das Logo-Intro läuft nur beim Ankommen (Anmeldung, neue Sitzung, mehr als 30 Minuten Pause), nicht beim Klick auf „Cloud“
		// in der Kopfleiste (17.12.2026, Matthias). Nextcloud schickt keinen Referer, darum merkt sich ein Cookie, das an die
		// Sitzung gebunden ist, dass das Intro schon lief (apps.js setzt es bei jedem Aufruf der Startseite, 30 Minuten gleitend).
		$intro = $this->introEntscheidung();
		if ($intro['aus']) {
			Util::addHeader('style', [], 'body::before{background-image:none !important}');   // nur die Fläche in Hintergrundfarbe, kein Logo
		} elseif ($this->eigenesLogo()) {
			$this->introEinbinden();
		} else {
			// Ein anderes Logo (0.13.0): kein gezeichnetes Intro mit unserem Logo, sondern dieses Logo ruhig mit den Ladepunkten
			try {
				Util::addHeader('style', [], Server::get(Marke::class)->introCss());
			} catch (\Throwable $e) {
				Util::addHeader('style', [], 'body::before{background-image:none !important}');
			}
		}
		Server::get(IInitialStateService::class)->provideInitialState(Application::APP_ID, 'intro', $intro);
		Util::addScript(Application::APP_ID, 'apps');
		// Chat-Leiste über den Apps (Talk-Gespräch mit dem Assistenten; ohne Gespräch bleibt sie weg).
		// Konto und Name des Assistenten aus der App-Einstellung (assistent_konto, assistent_name),
		// Vorgabe "assistent"/"Assistent".
		$konfig = Server::get(IAppConfig::class);
		$wert = static function (string $schluessel, string $vorgabe) use ($konfig): string {
			try {
				return $konfig->getValueString(Application::APP_ID, $schluessel, $vorgabe) ?: $vorgabe;
			} catch (\Throwable $e) {
				return $vorgabe;   // nie die Startseite wegen einer Einstellung brechen
			}
		};
		Server::get(IInitialStateService::class)->provideInitialState(Application::APP_ID, 'assistent', [
			'konto' => $wert('assistent_konto', 'assistent'),
			'name' => $wert('assistent_name', 'Assistent'),
		]);
		$this->einstellungenBereitstellen();
		Util::addStyle(Application::APP_ID, 'kichat');
		Util::addScript(Application::APP_ID, 'kichat');
	}

	/**
	 * Startdaten für apps.js: was das Konto auf der Startseite eingerichtet hat (heimstart/layout, siehe LayoutController) und
	 * welche Möglichkeiten es gibt (Euro-Office: neue Dokumente, Whiteboard: neue Tafel).
	 */
	private function einstellungenBereitstellen(): void {
		$zustand = Server::get(IInitialStateService::class);
		$layout = false;   // false statt null: Nextcloud meldet für null „Invalid layout data“ im Protokoll
		$moeglich = ['eurooffice' => false, 'whiteboard' => false];
		try {
			$nutzer = Server::get(IUserSession::class)->getUser();
			if ($nutzer !== null) {
				$roh = Server::get(IConfig::class)->getUserValue($nutzer->getUID(), Application::APP_ID, 'layout', '');
				$daten = $roh !== '' ? json_decode($roh, true) : null;
				$layout = is_array($daten) ? $daten : false;
				$verwaltung = Server::get(IAppManager::class);
				foreach (array_keys($moeglich) as $app) {
					$moeglich[$app] = $verwaltung->isEnabledForUser($app, $nutzer);
				}
			}
		} catch (\Throwable $e) {
			// nie die Startseite wegen einer Einstellung brechen
		}
		$zustand->provideInitialState(Application::APP_ID, 'layout', $layout);
		$zustand->provideInitialState(Application::APP_ID, 'moeglichkeiten', $moeglich);
		$zustand->provideInitialState(Application::APP_ID, 'store', $this->storeZustand());
	}

	/**
	 * Neue Apps laden (17.12.2026): welche vom Administrator freigegebenen Apps es noch nicht gibt (nur Kennungen, Namen holt
	 * apps.js erst beim Öffnen des Fensters), ob das Konto Administrator ist und wohin die Verwaltungsseite zeigt.
	 *
	 * @return array{ids: list<string>, admin: bool, verwaltung: string}
	 */
	private function storeZustand(): array {
		$zustand = ['ids' => [], 'admin' => false, 'verwaltung' => ''];
		try {
			$nutzer = Server::get(IUserSession::class)->getUser();
			if ($nutzer === null) {
				return $zustand;
			}
			$zustand['ids'] = Server::get(Freigabe::class)->installierbar();
			$zustand['admin'] = Server::get(IGroupManager::class)->isAdmin($nutzer->getUID());
			if ($zustand['admin']) {
				$zustand['verwaltung'] = Server::get(IURLGenerator::class)->linkToRoute('settings.AdminSettings.index', ['section' => Application::APP_ID]);
			}
		} catch (\Throwable $e) {
			// nie die Startseite wegen der App-Liste brechen
		}
		return $zustand;
	}

	/**
	 * KI-Chat in der Kopfleiste (17.12.2026): auf jeder Seite mit Kopfleiste, aber nur, wenn der Administrator den Assistenten
	 * eingetragen hat (chat_url und chat_token) oder seit 0.9.0 das Sprachmodell der Agenten (agenten_url, agenten_key); sonst bleibt
	 * alles wie es war, auch die Glocke der Benachrichtigungen.
	 */
	private function chatEinbinden(BeforeTemplateRenderedEvent $event): void {
		try {
			if (!$event->isLoggedIn() || $event->getResponse()->getRenderAs() !== TemplateResponse::RENDER_AS_USER) {
				return;
			}
			// Der Chat erscheint, sobald es einen Agenten geben kann: den Assistenten (OpenClaw) oder das Sprachmodell der Agenten
			$assistentDa = Server::get(Assistent::class)->konfiguriert();
			if (!$assistentDa && !Server::get(Sprachmodell::class)->konfiguriert()) {
				return;
			}
			$konfig = Server::get(IAppConfig::class);
			$name = 'Assistent';
			try {
				$name = $konfig->getValueString(Application::APP_ID, 'assistent_name', 'Assistent') ?: 'Assistent';
			} catch (\Throwable $e) {
				// Vorgabe
			}
			Server::get(IInitialStateService::class)->provideInitialState(Application::APP_ID, 'chat', [
				'name' => $name,
				'assistent' => $assistentDa,
				'tageAktiv' => $konfig->getValueInt(Application::APP_ID, 'chat_tage_aktiv', 30),
				'tageArchiv' => $konfig->getValueInt(Application::APP_ID, 'chat_tage_archiv', 90),
				// Gespräche mit neuen Ergebnissen wiederkehrender Aufgaben (Punkt am Chat-Symbol, 0.11.0)
				'ungelesen' => $this->ungelesen(),
				// Dürfen die Agenten an die eigenen Dokumente? Standard ja, abschaltbar im Chat (0.12.0)
				'dokumente' => $this->dokumenteErlaubt(),
			]);
			Util::addStyle(Application::APP_ID, 'chat');
			Util::addStyle(Application::APP_ID, 'agenteditor');
			Util::addScript(Application::APP_ID, 'erklaerung');
			Util::addScript(Application::APP_ID, 'agenteditor');
			Util::addScript(Application::APP_ID, 'aufgaben');
			Util::addScript(Application::APP_ID, 'chat');
		} catch (\Throwable $e) {
			// nie eine Seite wegen des Chats brechen
		}
	}

	/** Stylesheet mit Name und Logo der Firma (MarkeController::css); die Adresse ändert sich mit jeder Änderung daran */
	private function markeEinbinden(): void {
		try {
			Util::addHeader('link', ['rel' => 'stylesheet', 'href' => Server::get(Marke::class)->cssAdresse()]);
		} catch (\Throwable $e) {
			// nie eine Seite wegen des Logos brechen
		}
	}

	/** Ist das eingestellte Logo unser eigenes (theme/logo.svg)? Nur dann zeichnet das Intro es nach. Ohne Logo-Angaben: ja (wie bisher) */
	private function eigenesLogo(): bool {
		try {
			$logo = Server::get(Marke::class)->logo();
			return !$logo['vorhanden'] || $logo['eigen'];
		} catch (\Throwable $e) {
			return true;
		}
	}

	private function dokumenteErlaubt(): bool {
		try {
			$nutzer = Server::get(IUserSession::class)->getUser();
			return $nutzer === null || Server::get(Agenten::class)->dokumenteErlaubt($nutzer->getUID());
		} catch (\Throwable $e) {
			return true;
		}
	}

	private function ungelesen(): int {
		try {
			$nutzer = Server::get(IUserSession::class)->getUser();
			return $nutzer === null ? 0 : Server::get(Chats::class)->anzahlUngelesen($nutzer->getUID());
		} catch (\Throwable $e) {
			return 0;   // etwa vor dem Update der Datenbank
		}
	}

	/**
	 * @return array{marke: string, aus: bool} marke: Kennzeichen der Sitzung (Wert des Cookies hs_intro); aus: Intro überspringen
	 */
	private function introEntscheidung(): array {
		try {
			$kennung = Server::get(ISession::class)->getId();
			$marke = substr(hash_hmac('sha256', $kennung, Server::get(IConfig::class)->getSystemValueString('secret', '')), 0, 20);
			$cookie = Server::get(IRequest::class)->getCookie('hs_intro');
			return ['marke' => $marke, 'aus' => is_string($cookie) && hash_equals($marke, $cookie)];
		} catch (\Throwable $e) {
			return ['marke' => '', 'aus' => false];
		}
	}

	/**
	 * Logo-Intro auf der Ladefläche (img/intro.svg, apps.css): als Daten-Adresse mit einer Zufallsmarke. Ein Bild mit
	 * gleicher Adresse hält der Browser samt Animation im Speicher; beim zweiten Aufruf der Startseite war sie schon
	 * abgelaufen und die Fläche blieb leer (11.12.2026 gemessen). So startet sie jedes Mal neu, ohne eigene Anfrage.
	 */
	private function introEinbinden(): void {
		$hell = $this->introAdresse('intro.svg');
		if ($hell === null) {
			return;   // apps.css zeigt dann img/intro.svg (beim ersten Aufruf mit Animation)
		}
		$css = 'body::before{background-image:' . $hell . ' !important}';
		$dunkel = $this->introAdresse('intro-dunkel.svg');
		if ($dunkel !== null) {
			$css .= '@media (prefers-color-scheme: dark){body:not([data-theme-light]):not([data-theme-light-highcontrast])::before'
				. '{background-image:' . $dunkel . ' !important}}'
				. 'body[data-theme-dark]::before,body[data-theme-dark-highcontrast]::before{background-image:' . $dunkel . ' !important}';
		}
		Util::addHeader('style', [], $css);
	}

	private function introAdresse(string $datei): ?string {
		$svg = @file_get_contents(__DIR__ . '/../../img/' . $datei);
		if ($svg === false) {
			return null;
		}
		$svg = preg_replace('/<!--.*?-->\s*/s', '', $svg) . '<!--' . bin2hex(random_bytes(4)) . '-->';
		// Ohne Anführungszeichen: Nextcloud schreibt den Text von addHeader HTML-maskiert (" wird &quot;) in die Seite.
		// rawurlencode maskiert alles, was in url() ohne Anführungszeichen stören würde (Leerzeichen, Klammern, Quotes).
		return 'url(data:image/svg+xml,' . rawurlencode($svg) . ')';
	}
}
