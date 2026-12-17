<?php

declare(strict_types=1);

namespace OCA\Heimstart\Settings;

use OCA\Heimstart\AppInfo\Application;
use OCP\IURLGenerator;
use OCP\Settings\IIconSection;

/** Eigener Abschnitt „Heimstart“ in den Verwaltungs-Einstellungen */
class AdminSection implements IIconSection {
	public function __construct(private IURLGenerator $url) {
	}

	public function getID(): string {
		return Application::APP_ID;
	}

	public function getName(): string {
		return 'Heimstart';
	}

	public function getPriority(): int {
		return 75;
	}

	public function getIcon(): string {
		return $this->url->imagePath(Application::APP_ID, 'app-dunkel.svg');
	}
}
