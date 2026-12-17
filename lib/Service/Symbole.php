<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\Http\Client\IClientService;
use OCP\IAppConfig;
use OCP\ITempManager;
use Psr\Log\LoggerInterface;

/**
 * Symbole noch nicht installierter Apps (17.12.2026, Hinweis von Matthias): Der App-Store liefert in seiner Liste kein Symbol,
 * aber jedes Release-Archiv enthält es (appinfo/info.xml verweist in <navigations><navigation><icon> auf eine Datei in img/).
 * Dieser Dienst lädt das Archiv einer freigegebenen App einmal, liest nur diese eine SVG-Datei heraus und merkt sie sich im
 * App-Datenordner (heimstart/icons, je App und Version). Findet er nichts, merkt er sich das 6 Stunden lang und die Startseite
 * zeigt den Anfangsbuchstaben.
 *
 * Sicherheit: Die Adresse kommt nur aus der Liste des App-Stores (nie vom Nutzer), die Nextcloud-Anfrageklasse blockiert lokale
 * Ziele, das Archiv ist auf 40 MB begrenzt und wird nicht entpackt (nur gelesen). Die SVG-Datei wird als Bild verwendet
 * (CSS-Maske) und mit Skript-Sperre ausgeliefert; Dateien mit Skripten, Ereignisattributen oder eingebetteten Objekten werden verworfen.
 */
class Symbole {
	private const MAX_ARCHIV = 40 * 1024 * 1024;
	private const MAX_SVG = 150 * 1024;
	private const VERSUCH_NACH = 21600;

	public function __construct(
		private IAppData $appData,
		private IClientService $clients,
		private ITempManager $temp,
		private LoggerInterface $logger,
	) {
	}

	/**
	 * @param array<string, mixed> $storeApp Eintrag der App aus der Liste des App-Stores
	 */
	public function holen(array $storeApp): ?string {
		$kennung = (string)($storeApp['id'] ?? '');
		$release = $storeApp['releases'][0] ?? null;
		$adresse = (string)($release['download'] ?? '');
		if (!Freigabe::gueltig($kennung) || $adresse === '' || !str_starts_with($adresse, 'https://')) {
			return null;
		}
		$version = preg_replace('/[^0-9A-Za-z.+-]/', '_', (string)($release['version'] ?? '0')) ?: '0';
		$name = $kennung . '-' . $version;
		$ordner = $this->ordner();
		if ($ordner->fileExists($name . '.svg')) {
			return $ordner->getFile($name . '.svg')->getContent();
		}
		if ($ordner->fileExists($name . '.leer') && time() - $ordner->getFile($name . '.leer')->getMTime() < self::VERSUCH_NACH) {
			return null;
		}
		@set_time_limit(180);
		$svg = null;
		try {
			$svg = $this->ausArchiv($kennung, $adresse);
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Symbol von "' . $kennung . '" nicht lesbar: ' . $e->getMessage());
		}
		// Ältere Fassungen dieser App aufräumen
		foreach ($ordner->getDirectoryListing() as $datei) {
			if (str_starts_with($datei->getName(), $kennung . '-') && !str_starts_with($datei->getName(), $name . '.')) {
				$datei->delete();
			}
		}
		if ($svg !== null) {
			$ordner->newFile($name . '.svg', $svg);
		} elseif ($ordner->fileExists($name . '.leer')) {
			$ordner->getFile($name . '.leer')->putContent('1');
		} else {
			$ordner->newFile($name . '.leer', '1');
		}
		return $svg;
	}

	private function ordner(): ISimpleFolder {
		try {
			return $this->appData->getFolder('icons');
		} catch (NotFoundException $e) {
			return $this->appData->newFolder('icons');
		}
	}

	private function ausArchiv(string $kennung, string $adresse): ?string {
		$datei = $this->temp->getTemporaryFile('.tar.gz');
		if ($datei === false) {
			return null;
		}
		try {
			$this->clients->newClient()->get($adresse, [
				'sink' => $datei,
				'timeout' => 120,
				'progress' => static function ($gesamt, $geladen): void {
					if ($geladen > self::MAX_ARCHIV) {
						throw new \RuntimeException('Archiv zu groß');
					}
				},
			]);
			return $this->lese($datei, $kennung);
		} finally {
			@unlink($datei);
		}
	}

	/** Liest ein tar.gz Eintrag für Eintrag und merkt sich nur appinfo/info.xml und die SVG-Dateien in img/ */
	private function lese(string $datei, string $kennung): ?string {
		$gz = gzopen($datei, 'rb');
		if ($gz === false) {
			return null;
		}
		$info = null;
		$svgs = [];
		$langerName = null;
		$gelesen = 0;
		try {
			while (!gzeof($gz)) {
				$kopf = gzread($gz, 512);
				if ($kopf === false || strlen($kopf) < 512 || trim($kopf, "\0") === '') {
					break;
				}
				$name = rtrim(substr($kopf, 0, 100), "\0");
				if (substr($kopf, 257, 5) === 'ustar' && ($vorsatz = rtrim(substr($kopf, 345, 155), "\0")) !== '') {
					$name = $vorsatz . '/' . $name;
				}
				$groesse = (int)octdec(trim(substr($kopf, 124, 12), " \0"));
				$art = $kopf[156];
				$aufgefuellt = (int)(ceil($groesse / 512) * 512);
				if ($art === 'L') {   // GNU: der Name steht im folgenden Block
					$langerName = rtrim((string)gzread($gz, min($groesse, 4096)), "\0");
					$this->ueberspringen($gz, $aufgefuellt - min($groesse, 4096));
					continue;
				}
				if ($langerName !== null) {
					$name = $langerName;
					$langerName = null;
				}
				$ziel = ($art === '0' || $art === "\0") && $groesse > 0
					&& preg_match('#^[^/]+/(appinfo/info\.xml|img/[^/]+\.svg)$#', $name, $treffer) === 1;
				if ($ziel && $groesse <= self::MAX_SVG && $gelesen < 3 * 1024 * 1024) {
					$inhalt = (string)gzread($gz, $groesse);
					$gelesen += $groesse;
					$this->ueberspringen($gz, $aufgefuellt - $groesse);
					if ($treffer[1] === 'appinfo/info.xml') {
						$info = $inhalt;
					} else {
						$svgs[basename($name)] = $inhalt;
					}
				} else {
					$this->ueberspringen($gz, $aufgefuellt);
				}
			}
		} finally {
			gzclose($gz);
		}
		$symbol = 'app.svg';
		if ($info !== null) {
			$xml = @simplexml_load_string($info, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
			if ($xml !== false && isset($xml->navigations->navigation[0]->icon)) {
				$symbol = basename((string)$xml->navigations->navigation[0]->icon);
			}
		}
		foreach ([$symbol, 'app.svg', $kennung . '.svg'] as $kandidat) {
			if (isset($svgs[$kandidat]) && self::sauber($svgs[$kandidat])) {
				return $svgs[$kandidat];
			}
		}
		return null;
	}

	/** @param resource $gz */
	private function ueberspringen($gz, int $bytes): void {
		if ($bytes > 0) {
			gzseek($gz, $bytes, SEEK_CUR);
		}
	}

	/** Nur ein schlichtes Bild: keine Skripte, Ereignisattribute, eingebetteten Seiten oder Entitäten */
	public static function sauber(string $svg): bool {
		return stripos($svg, '<svg') !== false
			&& preg_match('/<\s*(script|foreignObject|iframe|embed|object|!ENTITY)|\son[a-z]+\s*=|javascript:|data:text\/html/i', $svg) !== 1;
	}
}
