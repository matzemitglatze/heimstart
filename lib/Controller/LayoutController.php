<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataResponse;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;

/**
 * Speichert, was ein Konto auf seiner Startseite eingerichtet hat (15.12.2026, Matthias): welche Symbole ausgeblendet
 * sind, welche Gruppen es gibt und in welcher Reihenfolge alles steht. Als Nutzer-Einstellung heimstart/layout (JSON).
 * Die Standard-Schnittstelle der Nextcloud (provisioning_api) nimmt für fremde Apps keine Einstellungen an (HTTP 400).
 */
class LayoutController extends Controller {
	private const MAX_BYTES = 20000;

	public function __construct(
		string $appName,
		IRequest $request,
		private IConfig $config,
		private IUserSession $session,
	) {
		parent::__construct($appName, $request);
	}

	#[NoAdminRequired]
	public function speichern(string $layout): DataResponse {
		$nutzer = $this->session->getUser();
		if ($nutzer === null) {
			return new DataResponse(['fehler' => 'nicht angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		if (strlen($layout) > self::MAX_BYTES) {
			return new DataResponse(['fehler' => 'zu groß'], Http::STATUS_BAD_REQUEST);
		}
		$daten = json_decode($layout, true);
		if (!is_array($daten)) {
			return new DataResponse(['fehler' => 'kein JSON'], Http::STATUS_BAD_REQUEST);
		}
		$this->config->setUserValue($nutzer->getUID(), Application::APP_ID, 'layout', $layout);
		return new DataResponse(['ok' => true]);
	}
}
