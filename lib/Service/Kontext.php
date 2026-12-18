<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\Files\File;
use OCP\Files\IRootFolder;
use OCP\Http\Client\IClientService;
use OCP\IAppConfig;
use OCP\ITempManager;
use Psr\Log\LoggerInterface;

/**
 * Die Datei, die ein Konto im Browser gerade offen hat (Excel, Word, Text …), als Kontext für den KI-Chat (17.12.2026, Matthias).
 * Gelesen wird mit den Rechten des Kontos (nie mit denen des Assistenten); der Inhalt wird als Text ausgezogen und gekürzt.
 * Ohne Fremdprogramm: docx, xlsx, pptx und OpenDocument sind ZIP-Dateien mit XML, Texte werden gelesen wie sie sind.
 * PDF nur mit Apache Tika (App-Einstellung tika_url, bei den Mandanten der Container „tika“, 18.12.2026); ohne Tika nur der Name.
 */
class Kontext {
	public const MAX_ZEICHEN = 24000;
	private const MAX_DATEI = 30 * 1024 * 1024;
	private const MAX_TEIL = 8 * 1024 * 1024;

	public function __construct(
		private IRootFolder $wurzel,
		private ITempManager $temp,
		private LoggerInterface $logger,
		private IClientService $http,
		private IAppConfig $config,
	) {
	}

	/**
	 * Nur Angaben zur Datei (Name, Pfad, Art), ohne Inhalt.
	 *
	 * @return array{id: int, name: string, pfad: string, mime: string, groesse: int, mtime: int}|null null, wenn es sie nicht gibt oder das Konto sie nicht lesen darf
	 */
	public function info(string $uid, int $dateiId): ?array {
		$datei = $this->finden($uid, $dateiId);
		if ($datei === null) {
			return null;
		}
		$pfad = $this->wurzel->getUserFolder($uid)->getRelativePath($datei->getPath());
		return ['id' => $dateiId, 'name' => $datei->getName(), 'pfad' => (string)$pfad, 'mime' => $datei->getMimeType(), 'groesse' => $datei->getSize(), 'mtime' => $datei->getMTime()];
	}

	/**
	 * Angaben und Text der Datei.
	 *
	 * @return array{id: int, name: string, pfad: string, mime: string, groesse: int, mtime: int, text: string|null, gekuerzt: bool}|null
	 */
	public function lesen(string $uid, int $dateiId): ?array {
		$info = $this->info($uid, $dateiId);
		$datei = $this->finden($uid, $dateiId);
		if ($info === null || $datei === null) {
			return null;
		}
		$info['text'] = null;
		$info['gekuerzt'] = false;
		try {
			$text = $this->textVon($datei);
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Inhalt von Datei ' . $dateiId . ' nicht lesbar: ' . $e->getMessage());
			$text = null;
		}
		if ($text !== null) {
			$text = trim(preg_replace("/[ \t]+\n/", "\n", $text) ?? $text);
			if (mb_strlen($text) > self::MAX_ZEICHEN) {
				$text = mb_substr($text, 0, self::MAX_ZEICHEN);
				$info['gekuerzt'] = true;
			}
		}
		$info['text'] = $text;
		return $info;
	}

	private function finden(string $uid, int $dateiId): ?File {
		try {
			$knoten = $this->wurzel->getUserFolder($uid)->getById($dateiId);
		} catch (\Throwable $e) {
			return null;
		}
		foreach ($knoten as $k) {
			if ($k instanceof File && $k->isReadable()) {
				return $k;
			}
		}
		return null;
	}

	private function textVon(File $datei): ?string {
		$name = strtolower($datei->getName());
		$endung = pathinfo($name, PATHINFO_EXTENSION);
		$mime = $datei->getMimeType();
		if ($datei->getSize() > self::MAX_DATEI) {
			return null;
		}
		if (str_starts_with($mime, 'text/') || in_array($endung, ['txt', 'md', 'csv', 'tsv', 'json', 'xml', 'html', 'yml', 'yaml', 'log', 'ini', 'php', 'js', 'py', 'sql', 'ics', 'vcf'], true)) {
			$ressource = $datei->fopen('r');
			$inhalt = $ressource ? (string)stream_get_contents($ressource, 200000) : '';
			if ($ressource) {
				fclose($ressource);
			}
			return mb_convert_encoding($inhalt, 'UTF-8', 'UTF-8');
		}
		if ($endung === 'pdf' || $mime === 'application/pdf') {
			return $this->pdf($datei);
		}
		if (!in_array($endung, ['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp'], true) || !class_exists(\ZipArchive::class)) {
			return null;
		}
		$temp = $this->temp->getTemporaryFile('.' . $endung);
		if ($temp === false) {
			return null;
		}
		try {
			$quelle = $datei->fopen('r');
			$ziel = fopen($temp, 'wb');
			if (!$quelle || !$ziel) {
				return null;
			}
			stream_copy_to_stream($quelle, $ziel);
			fclose($quelle);
			fclose($ziel);
			$zip = new \ZipArchive();
			if ($zip->open($temp) !== true) {
				return null;
			}
			try {
				return match ($endung) {
					'docx' => $this->docx($zip),
					'xlsx' => $this->xlsx($zip),
					'pptx' => $this->pptx($zip),
					default => $this->opendocument($zip),
				};
			} finally {
				$zip->close();
			}
		} finally {
			@unlink($temp);
		}
	}

	/** Text einer PDF über Apache Tika (nur wenn eingetragen; Tika läuft im Stack, die Datei verlässt den Server nicht) */
	private function pdf(File $datei): ?string {
		$url = rtrim(trim($this->config->getValueString(Application::APP_ID, 'tika_url', '')), '/');
		if ($url === '') {
			return null;
		}
		$quelle = $datei->fopen('r');
		if (!$quelle) {
			return null;
		}
		try {
			$antwort = $this->http->newClient()->put($url . '/tika', [
				'body' => $quelle,
				'headers' => ['Accept' => 'text/plain; charset=UTF-8', 'Content-Type' => 'application/pdf'],
				'timeout' => 60,
				'nextcloud' => ['allow_local_address' => true],
			]);
			$text = (string)$antwort->getBody();
		} finally {
			if (is_resource($quelle)) {
				fclose($quelle);
			}
		}
		$text = trim(preg_replace("/\n{3,}/", "\n\n", $text) ?? $text);
		return $text === '' ? null : mb_convert_encoding($text, 'UTF-8', 'UTF-8');
	}

	private function teil(\ZipArchive $zip, string $name): ?string {
		$stat = $zip->statName($name);
		if ($stat === false || $stat['size'] > self::MAX_TEIL) {
			return null;
		}
		$inhalt = $zip->getFromName($name);
		return $inhalt === false ? null : $inhalt;
	}

	private static function entitaeten(string $s): string {
		return html_entity_decode($s, ENT_QUOTES | ENT_XML1, 'UTF-8');
	}

	private function docx(\ZipArchive $zip): ?string {
		$xml = $this->teil($zip, 'word/document.xml');
		if ($xml === null) {
			return null;
		}
		$xml = preg_replace(['#</w:p>#', '#<w:tab/>#', '#<w:br[^>]*/>#', '#</w:tc>#'], ["\n", "\t", "\n", "\t"], $xml) ?? $xml;
		return self::entitaeten(strip_tags($xml));
	}

	private function pptx(\ZipArchive $zip): ?string {
		$folien = [];
		for ($i = 0; $i < $zip->numFiles; $i++) {
			$n = (string)$zip->getNameIndex($i);
			if (preg_match('#^ppt/slides/slide(\d+)\.xml$#', $n, $t) === 1) {
				$folien[(int)$t[1]] = $n;
			}
		}
		ksort($folien);
		$aus = '';
		foreach ($folien as $nr => $n) {
			$xml = $this->teil($zip, $n);
			if ($xml === null) {
				continue;
			}
			$xml = preg_replace('#</a:p>#', "\n", $xml) ?? $xml;
			$aus .= '--- Folie ' . $nr . " ---\n" . self::entitaeten(strip_tags($xml)) . "\n";
			if (strlen($aus) > self::MAX_ZEICHEN * 4) {
				break;
			}
		}
		return $aus;
	}

	private function opendocument(\ZipArchive $zip): ?string {
		$xml = $this->teil($zip, 'content.xml');
		if ($xml === null) {
			return null;
		}
		$xml = preg_replace(['#</text:p>#', '#</text:h>#', '#</table:table-cell>#', '#</table:table-row>#', '#<text:tab/>#', '#<text:line-break/>#'], ["\n", "\n", "\t", "\n", "\t", "\n"], $xml) ?? $xml;
		return self::entitaeten(strip_tags($xml));
	}

	private function xlsx(\ZipArchive $zip): ?string {
		$gemeinsam = [];
		$roh = $this->teil($zip, 'xl/sharedStrings.xml');
		if ($roh !== null) {
			$xml = @simplexml_load_string($roh, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
			if ($xml !== false) {
				foreach ($xml->si as $si) {
					$t = '';
					if (isset($si->t)) {
						$t = (string)$si->t;
					} else {
						foreach ($si->r as $r) {
							$t .= (string)$r->t;
						}
					}
					$gemeinsam[] = $t;
				}
			}
		}
		$namen = [];
		$mappe = $this->teil($zip, 'xl/workbook.xml');
		if ($mappe !== null) {
			$xml = @simplexml_load_string($mappe, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
			if ($xml !== false && isset($xml->sheets->sheet)) {
				foreach ($xml->sheets->sheet as $blatt) {
					$namen[] = (string)$blatt['name'];
				}
			}
		}
		$aus = '';
		for ($nr = 1; $nr <= 8; $nr++) {
			$roh = $this->teil($zip, 'xl/worksheets/sheet' . $nr . '.xml');
			if ($roh === null) {
				continue;
			}
			$xml = @simplexml_load_string($roh, 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
			if ($xml === false || !isset($xml->sheetData->row)) {
				continue;
			}
			$aus .= '--- Tabellenblatt „' . ($namen[$nr - 1] ?? ('Blatt ' . $nr)) . "“ ---\n";
			$zeilen = 0;
			foreach ($xml->sheetData->row as $zeile) {
				$felder = [];
				foreach ($zeile->c as $zelle) {
					$art = (string)$zelle['t'];
					$wert = match ($art) {
						's' => $gemeinsam[(int)$zelle->v] ?? '',
						'inlineStr' => (string)($zelle->is->t ?? ''),
						'b' => ((string)$zelle->v) === '1' ? 'WAHR' : 'FALSCH',
						default => (string)$zelle->v,
					};
					if (preg_match('/^([A-Z]+)\d+$/', (string)$zelle['r'], $t) === 1) {
						$spalte = 0;
						foreach (str_split($t[1]) as $buchstabe) {
							$spalte = $spalte * 26 + (ord($buchstabe) - 64);
						}
						$felder = array_pad($felder, $spalte - 1, '');
						$felder[$spalte - 1] = $wert;
					} else {
						$felder[] = $wert;
					}
				}
				if (implode('', $felder) !== '') {
					$aus .= implode("\t", $felder) . "\n";
				}
				if (++$zeilen >= 400 || strlen($aus) > self::MAX_ZEICHEN * 4) {
					break;
				}
			}
		}
		return $aus;
	}
}
