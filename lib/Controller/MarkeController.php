<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Marke;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\NoTwoFactorRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\DataResponse;
use OCP\IRequest;

/**
 * Name und Logo der Firma (0.13.0): das Stylesheet für jede Seite (öffentlich, auch für die Anmeldeseite) und für die Verwaltungsseite der
 * Stand und der Schalter „Name neben dem Logo“. Name und Logo selbst speichert die Verwaltungsseite über die Schnittstelle von theming.
 */
class MarkeController extends Controller {
	public function __construct(
		IRequest $request,
		private Marke $marke,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	/** /marke.css?v=<stand>: ein Jahr im Zwischenspeicher, eine Änderung bringt eine neue Adresse */
	#[PublicPage]
	#[NoCSRFRequired]
	#[NoTwoFactorRequired]
	public function css(): DataDisplayResponse {
		try {
			$css = $this->marke->css();
		} catch (\Throwable $e) {
			$css = '/* heimstart: Marke nicht verfügbar */';
		}
		$antwort = new DataDisplayResponse($css, 200, ['Content-Type' => 'text/css; charset=utf-8']);
		$antwort->cacheFor(31536000, true, true);
		return $antwort;
	}

	/** Verwaltungsseite (nur Administratoren): was gerade eingestellt ist */
	public function stand(): DataResponse {
		return new DataResponse($this->zustand());
	}

	public function speichern(bool $nameZeigen = true): DataResponse {
		$this->marke->nameZeigenSetzen($nameZeigen);
		return new DataResponse($this->zustand());
	}

	/** @return array<string, mixed> */
	private function zustand(): array {
		$logo = $this->marke->logo();
		return ['name' => $this->marke->name(), 'nameZeigen' => $this->marke->nameZeigen(), 'logo' => $this->marke->logoAdresse(),
			'eigen' => $logo['eigen'], 'art' => $logo['art'], 'verhaeltnis' => $logo['verhaeltnis'], 'css' => $this->marke->cssAdresse()];
	}
}
