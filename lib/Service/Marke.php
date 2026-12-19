<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Defaults;
use OCP\Files\IAppData;
use OCP\Files\AppData\IAppDataFactory;
use OCP\IAppConfig;
use OCP\IURLGenerator;
use Psr\Log\LoggerInterface;

/**
 * Name und Logo der Firma oben links in der Kopfleiste (0.13.0, 19.12.2026, Matthias: „Oben links soll standardmäßig der Firmenname des
 * Kunden stehen statt Cloud und das Logo des Kunden. Der Firmenname und das Logo sollen vom Admin angepasst werden können.“).
 *
 * Name und Logo sind die von Nextcloud (App theming): Der Administrator ändert sie auf der Verwaltungsseite Heimstart (js/verwaltung.js,
 * über die Schnittstelle von theming) oder unter „Design“. theme.sh setzt sie nur beim ersten Einrichten. Bis 0.12.0 stand „Cloud“ fest
 * im CSS (apple-stil.css), und theme.sh schrieb Name und Logo bei jedem Lauf neu.
 *
 * Diese Klasse baut daraus ein kleines Stylesheet (MarkeController, /marke.css?v=<stand>, jede Seite lädt es):
 * - Name rechts neben dem Logo (abschaltbar: App-Einstellung marke_name = '0', wenn das Logo den Namen schon enthält).
 * - Breite des Logos nach seinem Seitenverhältnis: Ein Logo im Querformat wird nicht auf ein Quadrat geschrumpft.
 * - Dunkler Modus nach Art des Logos (logo()): ein dunkles, einfarbiges Logo wird hell (invert, Farbton bleibt); eines aus dunklen und
 *   farbigen Teilen bekommt in der Kopfleiste eine helle Fläche; farbige und helle bleiben, wie sie sind.
 * - Das Logo-Intro der Startseite (img/intro.svg) zeichnet unser eigenes Logo nach; mit einem anderen Logo zeigt die Startseite statt dessen
 *   dieses Logo ruhig mit den drei Ladepunkten (BeforeTemplateRenderedListener). „Eigenes Logo“ heißt: gleicher SHA-1 wie in der
 *   App-Einstellung eigenes_logo (schreibt theme.sh aus theme/logo.svg).
 *
 * Die Prüfung des Logos liest die Bilddatei; das Ergebnis liegt in der App-Einstellung marke_logo und gilt, bis Nextcloud den Zähler
 * theming/cachebuster erhöht (bei jeder Änderung an Name, Logo, Farben).
 */
class Marke {
	/** Höhe des Logos in der Kopfleiste (apple-stil.css) und größte Breite, in Pixeln */
	private const HOEHE = 34;
	private const MAX_BREITE = 168;
	/** Ab dieser relativen Helligkeit (0 … 1) gilt eine Farbe nicht mehr als dunkel */
	private const DUNKEL = 0.08;

	private ?array $logoInfo = null;

	public function __construct(
		private IAppConfig $config,
		private IAppDataFactory $appData,
		private Defaults $defaults,
		private IURLGenerator $urls,
		private LoggerInterface $logger,
	) {
	}

	/** Name der Firma (theming/name; ohne eigenen Namen der von Nextcloud) */
	public function name(): string {
		return trim($this->defaults->getName());
	}

	public function nameZeigen(): bool {
		return $this->config->getValueString(Application::APP_ID, 'marke_name', '1') !== '0';
	}

	public function nameZeigenSetzen(bool $an): void {
		if ($an) {
			$this->config->deleteKey(Application::APP_ID, 'marke_name');
		} else {
			$this->config->setValueString(Application::APP_ID, 'marke_name', '0');
		}
	}

	/** Zähler von theming: steigt bei jeder Änderung an Name, Logo oder Farben */
	private function cachebuster(): string {
		try {
			return (string)$this->config->getValueInt('theming', 'cachebuster', 0);
		} catch (\Throwable $e) {
			try {
				return $this->config->getValueString('theming', 'cachebuster', '0');
			} catch (\Throwable $e2) {
				return '0';
			}
		}
	}

	/** Für die Adresse des Stylesheets: ändert sich mit Name, Logo, Schalter und Version von heimstart */
	public function stand(): string {
		$version = '';
		try {
			$version = $this->config->getValueString(Application::APP_ID, 'installed_version', '');
		} catch (\Throwable $e) {
			// ohne Version
		}
		return substr(sha1($this->cachebuster() . '|' . ($this->nameZeigen() ? '1' : '0') . '|' . $version), 0, 12);
	}

	public function cssAdresse(): string {
		return $this->urls->linkToRoute(Application::APP_ID . '.marke.css', ['v' => $this->stand()]);
	}

	/** Adresse des Logos (theming), '' ohne eigenes */
	public function logoAdresse(): string {
		$mime = '';
		try {
			$mime = $this->config->getValueString('theming', 'logoMime', '');
		} catch (\Throwable $e) {
			// kein Logo
		}
		return $mime === '' ? '' : $this->urls->linkToRoute('theming.Theming.getImage', ['key' => 'logo']) . '?v=' . $this->cachebuster();
	}

	/**
	 * Was für ein Logo eingestellt ist.
	 *
	 * @return array{vorhanden: bool, eigen: bool, art: string, verhaeltnis: float} art: 'dunkel' (einfarbig dunkel, im dunklen Modus umkehren),
	 *                                                                             'gemischt' (dunkel und farbig: helle Fläche), 'farbig'
	 */
	public function logo(): array {
		if ($this->logoInfo !== null) {
			return $this->logoInfo;
		}
		$cb = $this->cachebuster();
		$eigenesSha = $this->config->getValueString(Application::APP_ID, 'eigenes_logo', '');
		try {
			$gespeichert = json_decode($this->config->getValueString(Application::APP_ID, 'marke_logo', ''), true);
		} catch (\Throwable $e) {
			$gespeichert = null;
		}
		if (is_array($gespeichert) && ($gespeichert['cb'] ?? null) === $cb && ($gespeichert['eigenes'] ?? null) === $eigenesSha && isset($gespeichert['info'])) {
			return $this->logoInfo = $gespeichert['info'];
		}
		$info = ['vorhanden' => false, 'eigen' => false, 'art' => 'farbig', 'verhaeltnis' => 1.0];
		$inhalt = $this->logoLesen();
		if ($inhalt !== null) {
			$info['vorhanden'] = true;
			$info['eigen'] = $eigenesSha !== '' && hash_equals($eigenesSha, sha1($inhalt));
			$istSvg = preg_match('/<svg[\s>]/i', substr($inhalt, 0, 4096)) === 1;
			$info['verhaeltnis'] = round($istSvg ? self::svgVerhaeltnis($inhalt) : self::rasterVerhaeltnis($inhalt), 3);
			$info['art'] = $istSvg ? self::svgArt($inhalt) : self::rasterArt($inhalt);
		}
		try {
			$this->config->setValueString(Application::APP_ID, 'marke_logo', json_encode(['cb' => $cb, 'eigenes' => $eigenesSha, 'info' => $info]));
		} catch (\Throwable $e) {
			// beim nächsten Mal wieder rechnen
		}
		return $this->logoInfo = $info;
	}

	private function logoLesen(): ?string {
		try {
			if ($this->config->getValueString('theming', 'logoMime', '') === '') {
				return null;
			}
			/** @var IAppData $daten */
			$daten = $this->appData->get('theming');
			$inhalt = $daten->getFolder('global')->getFolder('images')->getFile('logo')->getContent();
			return $inhalt !== '' ? $inhalt : null;
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Logo von theming nicht lesbar: ' . $e->getMessage());
			return null;
		}
	}

	private static function svgVerhaeltnis(string $svg): float {
		if (preg_match('/<svg\b[^>]*>/is', $svg, $m) !== 1) {
			return 1.0;
		}
		$kopf = $m[0];
		if (preg_match('/viewBox\s*=\s*["\']\s*[-\d.eE]+[\s,]+[-\d.eE]+[\s,]+([\d.eE]+)[\s,]+([\d.eE]+)/i', $kopf, $v) === 1 && (float)$v[2] > 0) {
			return self::begrenzt((float)$v[1] / (float)$v[2]);
		}
		if (preg_match('/\swidth\s*=\s*["\']\s*([\d.]+)/i', $kopf, $b) === 1 && preg_match('/\sheight\s*=\s*["\']\s*([\d.]+)/i', $kopf, $h) === 1 && (float)$h[1] > 0) {
			return self::begrenzt((float)$b[1] / (float)$h[1]);
		}
		return 1.0;
	}

	private static function rasterVerhaeltnis(string $bild): float {
		$g = @getimagesizefromstring($bild);
		return is_array($g) && $g[1] > 0 ? self::begrenzt($g[0] / $g[1]) : 1.0;
	}

	private static function begrenzt(float $v): float {
		return max(0.25, min(8.0, $v));
	}

	/** Relative Helligkeit (WCAG) einer Farbe aus 0 … 255 */
	private static function helligkeit(int $r, int $g, int $b): float {
		$lin = static function (int $c): float {
			$c /= 255;
			return $c <= 0.03928 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
		};
		return 0.2126 * $lin($r) + 0.7152 * $lin($g) + 0.0722 * $lin($b);
	}

	/** @return array{0: int, 1: int, 2: int}|null */
	private static function farbe(string $f): ?array {
		$f = strtolower(trim($f));
		$namen = ['black' => [0, 0, 0], 'white' => [255, 255, 255], 'gray' => [128, 128, 128], 'grey' => [128, 128, 128]];
		if (isset($namen[$f])) {
			return $namen[$f];
		}
		if (preg_match('/^#([0-9a-f])([0-9a-f])([0-9a-f])([0-9a-f])?$/', $f, $m) === 1) {
			return [hexdec($m[1] . $m[1]), hexdec($m[2] . $m[2]), hexdec($m[3] . $m[3])];
		}
		if (preg_match('/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/', $f, $m) === 1) {
			return [hexdec($m[1]), hexdec($m[2]), hexdec($m[3])];
		}
		if (preg_match('/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/', $f, $m) === 1) {
			return [min(255, (int)$m[1]), min(255, (int)$m[2]), min(255, (int)$m[3])];
		}
		return null;
	}

	/** Art eines SVG-Logos aus den Farben, die darin stehen (fill, stroke, stop-color, color); ohne jede Farbe zeichnet SVG schwarz */
	private static function svgArt(string $svg): string {
		if (preg_match('/<image\b/i', $svg) === 1) {
			return 'gemischt';   // eingebettetes Bild: unbekannt, sicherheitshalber mit heller Fläche
		}
		preg_match_all('/(?:fill|stroke|stop-color|color)\s*[:=]\s*["\']?\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|[a-zA-Z]+)/', $svg, $m);
		$dunkel = 0;
		$andere = 0;
		foreach ($m[1] as $f) {
			$k = strtolower($f);
			if (in_array($k, ['none', 'transparent', 'currentcolor', 'inherit', 'context-fill', 'context-stroke'], true)) {
				continue;
			}
			$rgb = self::farbe($k);
			if ($rgb === null) {
				$andere++;   // benannte Farbe wie „red“: farbig
			} elseif (self::helligkeit(...$rgb) < self::DUNKEL) {
				$dunkel++;
			} else {
				$andere++;
			}
		}
		if ($dunkel === 0 && $andere === 0) {
			return 'dunkel';
		}
		if ($andere === 0) {
			return 'dunkel';
		}
		return $dunkel > 0 ? 'gemischt' : 'farbig';
	}

	/** Art eines Raster-Logos (PNG, JPEG, WebP, GIF): auf 48 × 48 verkleinert, sichtbare Bildpunkte gezählt */
	private static function rasterArt(string $bild): string {
		if (!function_exists('imagecreatefromstring')) {
			return 'gemischt';
		}
		$quelle = @imagecreatefromstring($bild);
		if ($quelle === false) {
			return 'gemischt';
		}
		$klein = imagecreatetruecolor(48, 48);
		imagealphablending($klein, false);
		imagesavealpha($klein, true);
		imagefill($klein, 0, 0, imagecolorallocatealpha($klein, 0, 0, 0, 127));
		imagecopyresampled($klein, $quelle, 0, 0, 0, 0, 48, 48, imagesx($quelle), imagesy($quelle));
		$sichtbar = 0;
		$dunkel = 0;
		$hell = 0;
		$farbig = 0;
		for ($x = 0; $x < 48; $x++) {
			for ($y = 0; $y < 48; $y++) {
				$c = imagecolorat($klein, $x, $y);
				if ((($c >> 24) & 0x7F) > 90) {
					continue;   // durchsichtig
				}
				$sichtbar++;
				$r = ($c >> 16) & 0xFF;
				$g = ($c >> 8) & 0xFF;
				$b = $c & 0xFF;
				$l = self::helligkeit($r, $g, $b);
				if ($l < self::DUNKEL) {
					$dunkel++;
				} elseif (max($r, $g, $b) - min($r, $g, $b) > 60) {
					$farbig++;
				} elseif ($l > 0.8) {
					$hell++;
				}
			}
		}
		if ($sichtbar === 0) {
			return 'farbig';
		}
		if ($hell > $sichtbar * 0.3) {
			return 'farbig';   // eigener heller Hintergrund: steht im Dunklen schon auf einer Fläche
		}
		if ($dunkel > $sichtbar * 0.6 && $farbig < $sichtbar * 0.05) {
			return 'dunkel';
		}
		return $dunkel > $sichtbar * 0.15 ? 'gemischt' : 'farbig';
	}

	/** Text für eine Zeichenkette in CSS ("…") */
	private static function cssText(string $s): string {
		$s = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $s) ?? '';
		return '"' . addcslashes($s, "\\\"") . '"';
	}

	/** Das Stylesheet für /marke.css */
	public function css(): string {
		$logo = $this->logo();
		$breite = (int)round(min(self::MAX_BREITE, self::HOEHE * max(1.0, $logo['verhaeltnis'])));
		$name = $this->name();
		$c = [];
		$c[] = '/* heimstart: Name und Logo der Firma (lib/Service/Marke.php). Logo: ' . $logo['art'] . ($logo['eigen'] ? ', eigenes' : '') . ' */';
		// Kopfleiste: immer das Logo (nicht das eigene Kopfleisten-Logo von theming), in seiner Breite, ohne die Umkehrung von Nextcloud
		// Nextcloud legt das Logo absolut in einen Freiraum von 86 px; hier steht es im Fluss, damit der Name nach jeder Breite folgt
		$c[] = 'body #header #nextcloud{padding-inline-start:0!important}';
		$c[] = 'body #header #nextcloud .logo{position:static!important;flex:none;background-image:var(--image-logo,var(--image-logoheader))!important;'
			. 'width:' . $breite . 'px!important;background-position:left center!important;filter:none!important}';
		if ($this->nameZeigen() && $name !== '') {
			$c[] = 'body #header #nextcloud::after{content:' . self::cssText($name) . ';display:block;max-width:34vw;overflow:hidden;'
				. 'text-overflow:ellipsis;white-space:nowrap}';
		} else {
			$c[] = 'body #header #nextcloud::after{content:none;display:none}';
		}
		$dunkel = 'body[data-theme-dark],body[data-theme-dark-highcontrast]';
		$auto = 'body:not([data-theme-light]):not([data-theme-light-highcontrast])';
		if ($logo['art'] === 'dunkel') {
			// Einfarbig dunkel: im dunklen Modus hell, der Farbton bleibt (invert dreht ihn, hue-rotate dreht ihn zurück). Die Kopfleiste
			// steht extra da: ihre Grundregel oben (filter: none) wiegt mit zwei IDs mehr als „body… .logo“.
			$f = 'filter:invert(1) hue-rotate(180deg)!important';
			$ziele = '.logo,#header #nextcloud .logo';
			$c[] = '@media (prefers-color-scheme: dark){' . $this->auswahl($auto, $ziele) . '{' . $f . '}}';
			$c[] = $this->auswahl($dunkel, $ziele) . '{' . $f . '}';
			$c[] = '@media (prefers-contrast: more) and (prefers-color-scheme: dark){body#body-login:not([data-theme-light]) .logo{' . $f . '}}';
		} elseif ($logo['art'] === 'gemischt') {
			// Dunkle und farbige Teile: in der Kopfleiste auf einer hellen Fläche, damit nichts im Dunkeln verschwindet
			$flaeche = 'background-color:#fff;border-radius:6px;box-shadow:0 0 0 3px #fff';
			$c[] = '@media (prefers-color-scheme: dark){' . $auto . ' #header #nextcloud .logo{' . $flaeche . '}}';
			$c[] = $this->auswahl($dunkel, '#header #nextcloud .logo') . '{' . $flaeche . '}';
		}
		return implode("\n", $c) . "\n";
	}

	/** „a,b“ und „.x,.y“ → „a .x,a .y,b .x,b .y“ */
	private function auswahl(string $vorne, string $hinten): string {
		$liste = [];
		foreach (explode(',', $vorne) as $v) {
			foreach (explode(',', $hinten) as $h) {
				$liste[] = trim($v) . ' ' . trim($h);
			}
		}
		return implode(',', $liste);
	}

	/**
	 * Logo-Intro der Startseite für ein fremdes Logo: das Logo ruhig über der Mitte, darunter die drei Ladepunkte (body::after aus apps.css,
	 * sonst unsichtbar), früher als beim eigenen Intro. Ein Logo mit dunklen Teilen verschwände im dunklen Modus teilweise: dort liegt es wie in
	 * der Kopfleiste auf einer weißen Fläche (zweite Hintergrundebene, genau so groß wie das Logo plus Rand).
	 */
	public function introCss(): string {
		$logo = $this->logo();
		$r = max(0.2, (float)$logo['verhaeltnis']);
		$v = rtrim(rtrim(number_format($r, 3, '.', ''), '0'), '.');
		// Tatsächliche Größe des Logos im Kasten min(260px,60vw) × min(120px,22vh), Seitenverhältnis gewahrt
		$b = 'min(260px,60vw,min(120px,22vh)*' . $v . ')';
		$h = 'min(120px,22vh,min(260px,60vw)/' . $v . ')';
		$ort = 'center calc(50% - 46px)';
		$bild = 'body::before{background-image:var(--image-logo)!important;background-size:' . $b . ' ' . $h . '!important;'
			. 'background-position:' . $ort . '!important}'
			. 'body::after{visibility:visible!important;margin-top:44px!important;animation-delay:0s,0.5s,8s!important}';
		if ($logo['art'] === 'dunkel' || $logo['art'] === 'gemischt') {
			$pw = (int)round(min(260.0, 120.0 * $r)) + 32;
			$ph = (int)round(min(120.0, 260.0 / $r)) + 32;
			$flaeche = 'data:image/svg+xml,' . rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $pw . ' ' . $ph
				. '" preserveAspectRatio="none"><rect width="' . $pw . '" height="' . $ph . '" rx="14" fill="white"/></svg>');
			// url() ohne Anführungszeichen: Util::addHeader maskiert " im eingebetteten Stil zu &quot; (ungültiges CSS); die Adresse ist kodiert
			$regel = '::before{background-image:var(--image-logo),url(' . $flaeche . ')!important;'
				. 'background-size:' . $b . ' ' . $h . ',calc(' . $b . ' + 32px) calc(' . $h . ' + 32px)!important;'
				. 'background-position:' . $ort . ',' . $ort . '!important}';
			$punkte = '::after{margin-top:60px!important}';   // die Fläche reicht 16 px unter das Logo: Punkte etwas tiefer
			$dunkel = ['body:not([data-theme-light]):not([data-theme-light-highcontrast])', 'body[data-theme-dark]', 'body[data-theme-dark-highcontrast]'];
			$bild .= '@media (prefers-color-scheme: dark){' . $dunkel[0] . $regel . $dunkel[0] . $punkte . '}'
				. $dunkel[1] . $regel . $dunkel[1] . $punkte . $dunkel[2] . $regel . $dunkel[2] . $punkte;
		}
		return $bild;
	}
}
