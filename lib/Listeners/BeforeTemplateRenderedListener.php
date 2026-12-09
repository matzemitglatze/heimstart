<?php

declare(strict_types=1);

namespace OCA\Heimstart\Listeners;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IAppConfig;
use OCP\IInitialStateService;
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
		if (!$event instanceof BeforeTemplateRenderedEvent) {
			return;
		}
		if ($event->getResponse()->getApp() !== 'dashboard') {
			return;
		}

		// Startseite: Begrüßung, Assistent in der Mitte, darunter die Apps (Kalender, Talk, Dateien …)
		Util::addStyle(Application::APP_ID, 'apps');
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
		Util::addStyle(Application::APP_ID, 'kichat');
		Util::addScript(Application::APP_ID, 'kichat');
	}
}
