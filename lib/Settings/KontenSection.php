<?php

declare(strict_types=1);

namespace OCA\Heimstart\Settings;

use OCA\Heimstart\AppInfo\Application;
use OCP\IURLGenerator;
use OCP\L10N\IFactory;
use OCP\Settings\IIconSection;

/** Eigener Abschnitt „Kontenübersicht“ in den Verwaltungs-Einstellungen (0.13.0), Name in der Sprache des Kontos */
class KontenSection implements IIconSection {
	private const NAMEN = ['de' => 'Kontenübersicht', 'en' => 'Account overview', 'es' => 'Resumen de cuentas', 'fr' => 'Vue des comptes'];

	public function __construct(private IURLGenerator $url, private IFactory $sprachen) {
	}

	public function getID(): string {
		return Application::APP_ID . '_konten';
	}

	public function getName(): string {
		$l = substr(strtolower($this->sprachen->findLanguage()), 0, 2);
		return self::NAMEN[$l] ?? self::NAMEN['en'];
	}

	public function getPriority(): int {
		return 76;
	}

	public function getIcon(): string {
		return $this->url->imagePath(Application::APP_ID, 'konten-dunkel.svg');
	}
}
