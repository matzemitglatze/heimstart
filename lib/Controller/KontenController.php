<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Uebersicht;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\DataResponse;
use OCP\IRequest;
use Psr\Log\LoggerInterface;

/** Kontenübersicht (0.13.0): nur für Administratoren (ohne NoAdminRequired) */
class KontenController extends Controller {
	public function __construct(
		IRequest $request,
		private Uebersicht $uebersicht,
		private LoggerInterface $logger,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	public function daten(): DataResponse {
		try {
			return new DataResponse($this->uebersicht->daten());
		} catch (\Throwable $e) {
			$this->logger->error('heimstart: Kontenübersicht gescheitert: ' . $e->getMessage(), ['exception' => $e]);
			return new DataResponse(['fehler' => 'intern'], Http::STATUS_INTERNAL_SERVER_ERROR);
		}
	}
}
