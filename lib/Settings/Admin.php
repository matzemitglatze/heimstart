<?php

declare(strict_types=1);

namespace OCA\Heimstart\Settings;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\Settings\ISettings;
use OCP\Util;

/** Verwaltungsseite: welche Apps aus dem App-Store die Nutzer auf der Startseite laden dürfen (js/verwaltung.js) */
class Admin implements ISettings {
	public function getForm(): TemplateResponse {
		Util::addStyle(Application::APP_ID, 'verwaltung');
		Util::addScript(Application::APP_ID, 'verwaltung');
		return new TemplateResponse(Application::APP_ID, 'verwaltung', [], '');
	}

	public function getSection(): string {
		return Application::APP_ID;
	}

	public function getPriority(): int {
		return 10;
	}
}
