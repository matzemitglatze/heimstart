<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Http\Client\IClientService;
use OCP\IAppConfig;
use Psr\Log\LoggerInterface;

/**
 * Internet für Agenten (heimstart 0.10.0, 18.12.2026): suchen (SearXNG) und öffentliche Seiten lesen. Nur lesen, nie schreiben
 * (keine Formulare, kein POST, keine Anmeldung): Ein Agent, der Dateien liest und zugleich etwas ins Netz schicken kann, könnte Daten
 * hinaustragen. Darum diese festen Regeln, unabhängig von der Anweisung des Agenten:
 *
 * - **Keine selbst gebauten Adressen.** Ein Agent öffnet nur Adressen, die die Person geschrieben hat, die in früheren Antworten schon geprüft
 *   waren, die die Suche geliefert hat oder die als Link auf einer gelesenen Seite stehen (seit 0.10.1 streng so, siehe Agentenlauf). So kann eine präparierte Seite ihn nicht dazu bringen,
 *   „https://boese.example/?d=<Inhalt einer Datei>“ aufzurufen. Bei „Nur bestimmte Seiten“ zusätzlich nur diese Seiten (mit Unterdomains)
 *   und ihre Startseiten.
 * - **Nichts Internes:** nur http/https auf Port 80/443, jede aufgelöste IP muss öffentlich sein (kein Heimnetz, Docker-Netz, Router,
 *   169.254.x, 100.64/10). Die geprüfte IP wird für die Verbindung festgehalten (CURLOPT_RESOLVE), Weiterleitungen prüft diese Klasse selbst.
 *   Unabhängig davon, ob Nextcloud allow_local_remote_servers erlaubt.
 * - Höchstens 2 MB und 15 s je Seite, Text auf 15.000 Zeichen gekürzt, PDF über Tika (wenn eingerichtet).
 *
 * App-Einstellung suche_url: Adresse von SearXNG (bei den Mandanten http://searxng:8080, nur im Stack-Netz), mit format=json.
 */
class Netz {
	private const MAX_BYTES = 2 * 1024 * 1024;
	private const MAX_TEXT = 15000;
	private const MAX_LINKS = 60;
	private const MAX_TREFFER = 8;
	private const MAX_WEITERLEITUNGEN = 5;
	private const AGENT = 'Mozilla/5.0 (compatible; Heimstart-Agent/0.10; Nextcloud)';
	public const MAX_SEITEN = 20;

	public function __construct(
		private IClientService $clients,
		private IAppConfig $config,
		private LoggerInterface $logger,
	) {
	}

	public function sucheUrl(): string {
		return rtrim(trim($this->config->getValueString(Application::APP_ID, 'suche_url', '')), '/');
	}

	public function sucheVerfuegbar(): bool {
		return $this->sucheUrl() !== '';
	}

	// ---------- Seiten-Liste ----------

	/** „https://www.Beispiel.de/pfad“ → „beispiel.de“ (ohne www.), null wenn es keine Domain ist */
	public static function domain(string $eingabe): ?string {
		$e = mb_strtolower(trim($eingabe));
		if ($e === '') {
			return null;
		}
		if (!str_contains($e, '://')) {
			$e = 'https://' . $e;
		}
		$host = parse_url($e, PHP_URL_HOST);
		if (!is_string($host) || $host === '') {
			return null;
		}
		if (function_exists('idn_to_ascii') && preg_match('/[^\x20-\x7e]/', $host) === 1) {
			$host = idn_to_ascii($host, IDNA_DEFAULT, INTL_IDNA_VARIANT_UTS46) ?: $host;
		}
		$host = preg_replace('/^www\./', '', rtrim($host, '.')) ?? $host;
		return preg_match('/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/', $host) === 1 ? $host : null;
	}

	/**
	 * @param string|list<string> $eingabe Zeilen, Kommas oder Leerzeichen
	 * @return list<string> höchstens MAX_SEITEN Domains, ohne Doppelte
	 */
	public static function seitenListe(string|array $eingabe): array {
		$teile = is_array($eingabe) ? $eingabe : (preg_split('/[\s,;]+/u', $eingabe) ?: []);
		$liste = [];
		foreach ($teile as $t) {
			$d = self::domain((string)$t);
			if ($d !== null && !in_array($d, $liste, true)) {
				$liste[] = $d;
			}
		}
		return array_slice($liste, 0, self::MAX_SEITEN);
	}

	/** @param list<string> $seiten */
	private static function aufListe(string $host, array $seiten): bool {
		$host = preg_replace('/^www\./', '', mb_strtolower($host)) ?? $host;
		foreach ($seiten as $d) {
			if ($host === $d || str_ends_with($host, '.' . $d)) {
				return true;
			}
		}
		return false;
	}

	// ---------- Adressen ----------

	/** Gleiche Schreibweise für den Vergleich: Schema und Host klein, ohne #Anker */
	public static function normal(string $url): string {
		$url = trim($url);
		$url = preg_replace('/#.*$/s', '', $url) ?? $url;
		if (preg_match('#^(https?)://([^/?]+)(.*)$#i', $url, $m) === 1) {
			$rest = $m[3] === '' ? '/' : $m[3];
			return strtolower($m[1]) . '://' . strtolower($m[2]) . $rest;
		}
		return $url;
	}

	/** @return list<string> alle http(s)-Adressen in einem Text (auch aus Markdown-Links) */
	public static function adressenIn(string $text): array {
		if (preg_match_all('#https?://[^\s<>"\'\)\]]+#i', $text, $m) < 1) {
			return [];
		}
		return array_values(array_unique(array_map(static fn (string $u): string => self::normal(rtrim($u, '.,;:!?')), $m[0])));
	}

	/** Relative Adresse (href) gegen die Seite auflösen; null für mailto:, javascript: und Ähnliches */
	public static function aufloesen(string $href, string $basis): ?string {
		$href = trim(html_entity_decode($href, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
		if ($href === '' || str_starts_with($href, '#')) {
			return null;
		}
		if (preg_match('#^[a-z][a-z0-9+.-]*:#i', $href) === 1) {
			return preg_match('#^https?://#i', $href) === 1 ? self::normal($href) : null;
		}
		$b = parse_url($basis);
		if (!is_array($b) || !isset($b['scheme'], $b['host'])) {
			return null;
		}
		$vorne = $b['scheme'] . '://' . $b['host'] . (isset($b['port']) ? ':' . $b['port'] : '');
		if (str_starts_with($href, '//')) {
			return self::normal($b['scheme'] . ':' . $href);
		}
		if (str_starts_with($href, '/')) {
			$pfad = $href;
		} elseif (str_starts_with($href, '?')) {
			$pfad = ($b['path'] ?? '/') . $href;
		} else {
			$ordner = preg_replace('#/[^/]*$#', '/', $b['path'] ?? '/') ?? '/';
			$pfad = $ordner . $href;
		}
		// ./ und ../ auflösen
		[$nurPfad, $abfrage] = array_pad(explode('?', $pfad, 2), 2, null);
		$teile = [];
		foreach (explode('/', $nurPfad) as $t) {
			if ($t === '..') {
				array_pop($teile);
			} elseif ($t !== '.') {
				$teile[] = $t;
			}
		}
		$p = implode('/', $teile);
		if (!str_starts_with($p, '/')) {
			$p = '/' . $p;
		}
		return self::normal($vorne . $p . ($abfrage !== null ? '?' . $abfrage : ''));
	}

	/**
	 * Darf der Agent diese Adresse öffnen? Gibt den Grund zurück, wenn nicht (Text für das Sprachmodell).
	 *
	 * @param array{internet: string, seiten: list<string>, urls: array<string, true>} $k
	 */
	public function pruefen(string $url, array $k, bool $herkunftPruefen = true): ?string {
		$teile = parse_url($url);
		if (!is_array($teile) || !in_array(strtolower($teile['scheme'] ?? ''), ['http', 'https'], true) || empty($teile['host'])) {
			return 'Only http and https addresses.';
		}
		if (isset($teile['user']) || isset($teile['pass'])) {
			return 'Addresses with user names or passwords are not allowed.';
		}
		if (isset($teile['port']) && !in_array((int)$teile['port'], [80, 443], true)) {
			return 'Only the usual ports 80 and 443.';
		}
		$host = strtolower(trim($teile['host'], '[]'));
		if ($k['internet'] === 'liste' && !self::aufListe($host, $k['seiten'])) {
			return 'This agent may only read these sites: ' . implode(', ', $k['seiten']) . '.';
		}
		if ($herkunftPruefen) {
			$n = self::normal($url);
			$start = in_array($n, ['http://' . $host . '/', 'https://' . $host . '/'], true);
			if (!isset($k['urls'][$n]) && !($k['internet'] === 'liste' && $start)) {
				return 'You may only open addresses that appear in this conversation, in your search results or as links on pages you have read '
					. '(no addresses you build yourself). Search first, or ask the user for the link.';
			}
		}
		return null;
	}

	/** @return list<string> öffentliche IPs des Hosts; leer, wenn eine davon intern ist oder es keine gibt */
	private function oeffentlicheIps(string $host): array {
		$host = trim($host, '[]');
		$ips = [];
		if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
			$ips = [$host];
		} else {
			$v4 = @gethostbynamel($host);
			if (is_array($v4)) {
				$ips = $v4;
			}
			$v6 = @dns_get_record($host, DNS_AAAA);
			if (is_array($v6)) {
				foreach ($v6 as $r) {
					if (isset($r['ipv6'])) {
						$ips[] = $r['ipv6'];
					}
				}
			}
		}
		if ($ips === []) {
			return [];
		}
		foreach ($ips as $ip) {
			if (!self::oeffentlich($ip)) {
				return [];
			}
		}
		return array_values(array_unique($ips));
	}

	public static function oeffentlich(string $ip): bool {
		if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
			return false;
		}
		if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
			$n = ip2long($ip);
			// 100.64.0.0/10 (Carrier-NAT), 198.18.0.0/15 (Tests), 0.0.0.0/8
			if (($n & 0xFFC00000) === (ip2long('100.64.0.0') & 0xFFC00000) || ($n & 0xFFFE0000) === ip2long('198.18.0.0') || ($n >> 24) === 0) {
				return false;
			}
		} else {
			$p = strtolower($ip);
			// fc00::/7, fe80::/10, ::ffff:… (IPv4 dahinter prüfen), 64:ff9b::/96 (NAT64)
			if (preg_match('/^(f[cd]|fe[89ab])/', $p) === 1 || str_starts_with($p, '64:ff9b:')) {
				return false;
			}
			if (preg_match('/^::ffff:(\d+\.\d+\.\d+\.\d+)$/', $p, $m) === 1) {
				return self::oeffentlich($m[1]);
			}
		}
		return true;
	}

	// ---------- Suchen ----------

	/**
	 * @param array{internet: string, seiten: list<string>, urls: array<string, true>, sprache?: string} $k (urls bekommt die Treffer)
	 * @return array{treffer: list<array{titel: string, adresse: string, auszug: string}>}
	 * @throws WerkzeugFehler
	 */
	public function suchen(string $suche, array &$k): array {
		$suche = trim(preg_replace('/\s+/u', ' ', $suche) ?? $suche);
		if (mb_strlen($suche) < 2) {
			throw new WerkzeugFehler('Please give a search query.');
		}
		if (mb_strlen($suche) > 300) {
			$suche = mb_substr($suche, 0, 300);
		}
		if (!$this->sucheVerfuegbar()) {
			throw new WerkzeugFehler('Web search is not set up on this server. You can still read pages the user gives you.');
		}
		$treffer = $this->searx($suche, $k);
		if ($k['internet'] === 'liste') {
			$treffer = array_values(array_filter($treffer, fn (array $t): bool => self::aufListe((string)parse_url($t['adresse'], PHP_URL_HOST), $k['seiten'])));
			if ($treffer === []) {
				foreach (array_slice($k['seiten'], 0, 3) as $d) {
					foreach ($this->searx($suche . ' site:' . $d, $k) as $t) {
						if (self::aufListe((string)parse_url($t['adresse'], PHP_URL_HOST), $k['seiten'])) {
							$treffer[] = $t;
						}
					}
				}
			}
		}
		$treffer = array_slice($treffer, 0, self::MAX_TREFFER);
		foreach ($treffer as $t) {
			$k['urls'][$t['adresse']] = true;
		}
		if ($treffer === []) {
			return ['treffer' => [], 'hinweis' => 'No results. Try other words.'];
		}
		return ['treffer' => $treffer];
	}

	/** @return list<array{titel: string, adresse: string, auszug: string}> */
	private function searx(string $suche, array $k): array {
		try {
			$antwort = $this->clients->newClient()->get($this->sucheUrl() . '/search', [
				'query' => ['q' => $suche, 'format' => 'json', 'safesearch' => '1', 'language' => $k['sprache'] ?? 'all'],
				'headers' => ['Accept' => 'application/json'],
				'timeout' => 20,
				'http_errors' => false,
				// SearXNG liegt im Stack-Netz; die Adresse trägt der Administrator ein
				'nextcloud' => ['allow_local_address' => true],
			]);
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Websuche nicht erreichbar: ' . $e->getMessage());
			throw new WerkzeugFehler('The web search did not answer. Try again later.');
		}
		if ($antwort->getStatusCode() !== 200) {
			$this->logger->warning('heimstart: Websuche antwortet ' . $antwort->getStatusCode());
			throw new WerkzeugFehler('The web search did not answer. Try again later.');
		}
		$daten = json_decode((string)$antwort->getBody(), true);
		$liste = [];
		foreach ((array)($daten['results'] ?? []) as $r) {
			if (!is_array($r) || !is_string($r['url'] ?? null) || preg_match('#^https?://#i', $r['url']) !== 1) {
				continue;
			}
			$adresse = self::normal($r['url']);
			if (isset($liste[$adresse])) {
				continue;
			}
			$liste[$adresse] = ['titel' => mb_substr(trim((string)($r['title'] ?? '')), 0, 200), 'adresse' => $adresse,
				'auszug' => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($r['content'] ?? '')) ?? ''), 0, 400)];
		}
		return array_values($liste);
	}

	// ---------- Lesen ----------

	/**
	 * @param array{internet: string, seiten: list<string>, urls: array<string, true>} $k (urls bekommt die Links der Seite)
	 * @return array<string, mixed>
	 * @throws WerkzeugFehler
	 */
	public function lesen(string $adresse, array &$k, ?string $tikaUrl = null): array {
		$url = self::normal($adresse);
		$grund = $this->pruefen($url, $k);
		if ($grund !== null) {
			throw new WerkzeugFehler($grund);
		}
		for ($i = 0; ; $i++) {
			[$code, $kopf, $body] = $this->holen($url);
			if ($code >= 300 && $code < 400 && $kopf['location'] !== '') {
				if ($i >= self::MAX_WEITERLEITUNGEN) {
					throw new WerkzeugFehler('Too many redirects.');
				}
				$ziel = self::aufloesen($kopf['location'], $url);
				if ($ziel === null) {
					throw new WerkzeugFehler('The page redirects to an address that cannot be opened.');
				}
				// Das Ziel einer Weiterleitung bestimmt der Server, nicht der Agent: keine Herkunftsprüfung, die anderen Regeln schon
				$grund = $this->pruefen($ziel, $k, false);
				if ($grund !== null) {
					throw new WerkzeugFehler('The page redirects elsewhere: ' . $grund);
				}
				$url = $ziel;
				continue;
			}
			break;
		}
		if ($code === 404 || $code === 410) {
			throw new WerkzeugFehler('Page not found (' . $code . ').');
		}
		if ($code === 401 || $code === 403) {
			throw new WerkzeugFehler('The site does not allow reading this page (' . $code . ').');
		}
		if ($code < 200 || $code >= 300) {
			throw new WerkzeugFehler('The site answered with an error (' . $code . ').');
		}
		$typ = strtolower(trim(explode(';', $kopf['typ'])[0]));
		$k['urls'][$url] = true;
		if ($typ === 'application/pdf' || ($typ === 'application/octet-stream' && str_starts_with($body, '%PDF'))) {
			$text = $tikaUrl !== null && $tikaUrl !== '' ? $this->pdfText($body, $tikaUrl) : null;
			if ($text === null) {
				throw new WerkzeugFehler('This is a PDF, and PDFs cannot be read on this server.');
			}
			return ['adresse' => $url, 'titel' => '', 'text' => self::kuerzen($text), 'links' => []];
		}
		if (in_array($typ, ['text/plain', 'text/markdown', 'text/csv', 'application/json'], true)) {
			return ['adresse' => $url, 'titel' => '', 'text' => self::kuerzen(self::utf8($body, $kopf['typ'])), 'links' => []];
		}
		if (!in_array($typ, ['text/html', 'application/xhtml+xml', ''], true)) {
			throw new WerkzeugFehler('This page is not text (' . $typ . ').');
		}
		[$titel, $text, $links] = self::html($body, $kopf['typ'], $url);
		foreach ($links as $l) {
			$k['urls'][$l['adresse']] = true;
		}
		return ['adresse' => $url, 'titel' => $titel, 'text' => self::kuerzen($text), 'links' => $links];
	}

	/** @return array{0: int, 1: array{location: string, typ: string}, 2: string} */
	private function holen(string $url): array {
		$teile = parse_url($url);
		$host = (string)$teile['host'];
		$port = (int)($teile['port'] ?? (strtolower((string)$teile['scheme']) === 'https' ? 443 : 80));
		$ips = $this->oeffentlicheIps($host);
		if ($ips === []) {
			throw new WerkzeugFehler('This address is not a public web site.');
		}
		$ip = $ips[0];
		$optionen = [
			'headers' => ['User-Agent' => self::AGENT, 'Accept' => 'text/html,application/xhtml+xml,text/plain;q=0.9,application/pdf;q=0.8,*/*;q=0.5',
				'Accept-Language' => 'de,en;q=0.8,es;q=0.6,fr;q=0.6'],
			'timeout' => 15,
			'connect_timeout' => 8,
			'http_errors' => false,
			'allow_redirects' => false,
			'stream' => true,
			'nextcloud' => ['allow_local_address' => false],
		];
		if (filter_var(trim($host, '[]'), FILTER_VALIDATE_IP) === false) {
			// Die geprüfte IP festhalten: zwischen Prüfung und Verbindung soll der Name nicht auf eine interne Adresse wechseln
			$optionen['curl'] = [CURLOPT_RESOLVE => [$host . ':' . $port . ':' . (str_contains($ip, ':') ? '[' . $ip . ']' : $ip)]];
		}
		try {
			$antwort = $this->clients->newClient()->get($url, $optionen);
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Seite nicht lesbar: ' . $e->getMessage());
			throw new WerkzeugFehler('The page could not be loaded (no connection or too slow).');
		}
		$body = $antwort->getBody();
		$inhalt = '';
		if (is_resource($body)) {
			while (!feof($body) && strlen($inhalt) <= self::MAX_BYTES) {
				$teil = fread($body, 65536);
				if ($teil === false) {
					break;
				}
				$inhalt .= $teil;
			}
			fclose($body);
		} else {
			$inhalt = (string)$body;
		}
		if (strlen($inhalt) > self::MAX_BYTES) {
			$inhalt = substr($inhalt, 0, self::MAX_BYTES);
		}
		return [$antwort->getStatusCode(), ['location' => (string)$antwort->getHeader('Location'), 'typ' => (string)$antwort->getHeader('Content-Type')], $inhalt];
	}

	private static function utf8(string $s, string $typ): string {
		$zeichensatz = '';
		if (preg_match('/charset=["\']?([A-Za-z0-9_-]+)/i', $typ, $m) === 1) {
			$zeichensatz = strtoupper($m[1]);
		}
		if ($zeichensatz === '' && preg_match('/<meta[^>]+charset=["\']?([A-Za-z0-9_-]+)/i', substr($s, 0, 4096), $m) === 1) {
			$zeichensatz = strtoupper($m[1]);
		}
		if ($zeichensatz !== '' && $zeichensatz !== 'UTF-8' && $zeichensatz !== 'UTF8') {
			$neu = @mb_convert_encoding($s, 'UTF-8', $zeichensatz);
			if (is_string($neu)) {
				return $neu;
			}
		}
		return mb_convert_encoding($s, 'UTF-8', 'UTF-8');
	}

	private static function kuerzen(string $text): string {
		$text = trim(preg_replace(["/[ \t\x{00A0}]+/u", "/\n[ \t]+/", "/\n{3,}/"], [' ', "\n", "\n\n"], $text) ?? $text);
		return mb_strlen($text) > self::MAX_TEXT ? mb_substr($text, 0, self::MAX_TEXT) . "\n…[cut]" : $text;
	}

	/**
	 * Text und Links aus HTML, ohne Skripte, Stile, Navigation und Fußzeile.
	 *
	 * @return array{0: string, 1: string, 2: list<array{text: string, adresse: string}>}
	 */
	public static function html(string $html, string $typ, string $basis): array {
		$html = self::utf8($html, $typ);
		$doc = new \DOMDocument();
		$alt = libxml_use_internal_errors(true);
		$doc->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING | LIBXML_COMPACT);
		libxml_clear_errors();
		libxml_use_internal_errors($alt);
		$titel = '';
		$t = $doc->getElementsByTagName('title')->item(0);
		if ($t !== null) {
			$titel = trim(preg_replace('/\s+/u', ' ', $t->textContent) ?? '');
		}
		$basisEl = $doc->getElementsByTagName('base')->item(0);
		if ($basisEl instanceof \DOMElement && $basisEl->getAttribute('href') !== '') {
			$basis = self::aufloesen($basisEl->getAttribute('href'), $basis) ?? $basis;
		}
		foreach (['script', 'style', 'noscript', 'svg', 'iframe', 'template', 'nav', 'footer', 'form', 'button', 'select', 'canvas', 'object', 'embed'] as $tag) {
			$weg = [];
			foreach ($doc->getElementsByTagName($tag) as $e) {
				$weg[] = $e;
			}
			foreach ($weg as $e) {
				$e->parentNode?->removeChild($e);
			}
		}
		$links = [];
		$gesehen = [];
		foreach ($doc->getElementsByTagName('a') as $a) {
			if (count($links) >= self::MAX_LINKS) {
				break;
			}
			$ziel = self::aufloesen($a->getAttribute('href'), $basis);
			$text = trim(preg_replace('/\s+/u', ' ', $a->textContent) ?? '');
			if ($ziel === null || $text === '' || isset($gesehen[$ziel])) {
				continue;
			}
			$gesehen[$ziel] = true;
			$links[] = ['text' => mb_substr($text, 0, 120), 'adresse' => $ziel];
		}
		$wurzel = $doc->getElementsByTagName('main')->item(0) ?? $doc->getElementsByTagName('article')->item(0) ?? $doc->getElementsByTagName('body')->item(0) ?? $doc;
		$text = '';
		self::textVon($wurzel, $text);
		return [$titel, $text, $links];
	}

	private static function textVon(\DOMNode $knoten, string &$text): void {
		static $block = ['p', 'div', 'section', 'article', 'main', 'header', 'aside', 'blockquote', 'pre', 'table', 'tr', 'ul', 'ol', 'dl', 'dt', 'dd', 'figure', 'figcaption', 'address'];
		foreach ($knoten->childNodes as $k) {
			if ($k instanceof \DOMText) {
				$text .= preg_replace('/\s+/u', ' ', $k->data) ?? '';
				continue;
			}
			if (!$k instanceof \DOMElement) {
				continue;
			}
			$tag = strtolower($k->tagName);
			if ($tag === 'br') {
				$text .= "\n";
				continue;
			}
			if (preg_match('/^h([1-6])$/', $tag, $m) === 1) {
				$text .= "\n\n" . str_repeat('#', (int)$m[1]) . ' ';
				self::textVon($k, $text);
				$text .= "\n";
				continue;
			}
			if ($tag === 'li') {
				$text .= "\n- ";
				self::textVon($k, $text);
				continue;
			}
			if ($tag === 'td' || $tag === 'th') {
				self::textVon($k, $text);
				$text .= ' | ';
				continue;
			}
			if (in_array($tag, $block, true)) {
				$text .= "\n";
				self::textVon($k, $text);
				$text .= "\n";
				continue;
			}
			self::textVon($k, $text);
		}
	}

	private function pdfText(string $inhalt, string $tikaUrl): ?string {
		try {
			$antwort = $this->clients->newClient()->put(rtrim($tikaUrl, '/') . '/tika', [
				'body' => $inhalt,
				'headers' => ['Accept' => 'text/plain; charset=UTF-8', 'Content-Type' => 'application/pdf'],
				'timeout' => 60,
				'nextcloud' => ['allow_local_address' => true],
			]);
			$text = trim((string)$antwort->getBody());
			return $text === '' ? null : mb_convert_encoding($text, 'UTF-8', 'UTF-8');
		} catch (\Throwable $e) {
			return null;
		}
	}
}
