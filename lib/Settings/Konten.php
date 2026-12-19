<?php

declare(strict_types=1);

namespace OCA\Heimstart\Settings;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\Settings\ISettings;
use OCP\Util;

/** Kontenübersicht für Administratoren (0.13.0): Speicher, zuletzt aktiv, KI-Nutzung, Sicherheit je Konto (js/konten.js, Service/Uebersicht.php) */
class Konten implements ISettings {
	public function getForm(): TemplateResponse {
		Util::addStyle(Application::APP_ID, 'konten');
		Util::addScript(Application::APP_ID, 'konten');
		return new TemplateResponse(Application::APP_ID, 'konten', [], '');
	}

	public function getSection(): string {
		return Application::APP_ID . '_konten';
	}

	public function getPriority(): int {
		return 10;
	}
}
