<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\App\IAppManager;
use OCP\IAppConfig;
use OCP\IConfig;

/**
 * Die Liste der Apps, die der Administrator zum Installieren freigegeben hat (Wunsch von Matthias, 17.12.2026):
 * Nutzer dürfen auf der Startseite neue Apps aus dem Nextcloud-App-Store laden, aber nur diese.
 *
 * Gespeichert als App-Einstellung heimstart/freigegebene_apps, durch Komma getrennte App-Kennungen. Das lässt sich auch
 * ohne die Verwaltungsseite setzen: occ config:app:set heimstart freigegebene_apps --value "notes,deck"
 */
class Freigabe {
	public const SCHLUESSEL = 'freigegebene_apps';

	public function __construct(
		private IAppConfig $appConfig,
		private IAppManager $appManager,
		private IConfig $config,
	) {
	}

	/** App-Kennungen sind klein geschrieben: Buchstaben, Ziffern, Unterstrich, Bindestrich */
	public static function gueltig(string $kennung): bool {
		return preg_match('/^[a-z0-9_-]{1,64}$/', $kennung) === 1;
	}

	/** @return list<string> */
	public function liste(): array {
		try {
			$roh = $this->appConfig->getValueString(Application::APP_ID, self::SCHLUESSEL, '');
		} catch (\Throwable $e) {
			return [];
		}
		return self::zerlegen($roh);
	}

	/** @param list<string> $kennungen */
	public function setzen(array $kennungen): void {
		$sauber = self::zerlegen(implode(',', $kennungen));
		$this->appConfig->setValueString(Application::APP_ID, self::SCHLUESSEL, implode(',', $sauber));
	}

	public function istFreigegeben(string $kennung): bool {
		return in_array($kennung, $this->liste(), true);
	}

	/** Ob der App-Store dieser Instanz Apps installieren darf (abgeschaltet oder Ordner nicht beschreibbar: nein) */
	public function storeErlaubt(): bool {
		if (!$this->config->getSystemValueBool('appstoreenabled', true)) {
			return false;
		}
		try {
			foreach (\OC::$APPSROOTS as $ordner) {
				if (!empty($ordner['writable']) && is_writable($ordner['path'])) {
					return true;
				}
			}
		} catch (\Throwable $e) {
			// unten: nein
		}
		return false;
	}

	/**
	 * Freigegebene Apps, die noch für niemanden eingeschaltet sind (nur die kann man „laden“). Eine App, die nur für
	 * bestimmte Gruppen eingeschaltet ist, gilt als vorhanden: Die Gruppenbeschränkung des Administrators bleibt.
	 *
	 * @return list<string>
	 */
	public function installierbar(): array {
		if (!$this->storeErlaubt()) {
			return [];
		}
		$ergebnis = [];
		foreach ($this->liste() as $kennung) {
			try {
				if (!$this->appManager->isEnabledForAnyone($kennung)) {
					$ergebnis[] = $kennung;
				}
			} catch (\Throwable $e) {
				// unbekannte App: weglassen
			}
		}
		return $ergebnis;
	}

	/** @return list<string> */
	private static function zerlegen(string $roh): array {
		$ergebnis = [];
		foreach (preg_split('/[\s,;]+/', strtolower($roh)) ?: [] as $teil) {
			if ($teil !== '' && self::gueltig($teil) && !in_array($teil, $ergebnis, true)) {
				$ergebnis[] = $teil;
			}
		}
		return $ergebnis;
	}
}
