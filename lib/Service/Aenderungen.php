<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCP\Files\File;
use OCP\Files\IAppData;
use OCP\Files\IRootFolder;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\ITempManager;
use OCP\IURLGenerator;

/**
 * Bestehende Dateien ändern, nur nach Bestätigung (heimstart 0.10.0, 18.12.2026). Ein Agent ändert nie selbst: Er schlägt eine Änderung vor
 * (vorschlagen), die Person sieht im Chat vorher/nachher und übernimmt oder verwirft sie (anwenden). Die Vorschau baut der Server aus der
 * tatsächlichen Änderung, nicht aus der Beschreibung des Agenten. Übernehmen schreibt eine neue Version (Nextcloud behält die alte unter
 * „Versionen“), dazu eine Kopie des alten Stands in den App-Daten für „Rückgängig“ (7 Tage).
 *
 * - Text (.md, .txt, .csv …): ganzer neuer Inhalt oder Ersetzungen.
 * - Word, Excel, PowerPoint, OpenDocument: nur Ersetzungen {alt, neu} im Text eines Absatzes (Excel: einer Zelle). Der neue Text übernimmt das
 *   Format der Stelle, an der der alte beginnt; alles andere an der Datei bleibt, wie es ist (Bilder, Tabellen, Formatvorlagen).
 *   Ganze Absätze hinzufügen oder löschen geht so nicht; dafür legt der Agent eine überarbeitete Kopie an.
 */
class Aenderungen {
	public const TEXT = ['txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'xml', 'html', 'htm', 'yml', 'yaml', 'ini', 'log', 'ics', 'vcf'];
	public const OFFICE = ['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp'];
	private const MAX_TEXT = 1024 * 1024;
	private const MAX_OFFICE = 30 * 1024 * 1024;
	/** Entpackt (0.10.1): ein ZIP von 30 MB kann Gigabytes XML enthalten; ohne Grenze liefe PHP in seine Speichergrenze */
	private const MAX_TEIL = 25 * 1024 * 1024;
	private const MAX_ENTPACKT = 80 * 1024 * 1024;
	private const MAX_ERSETZUNGEN = 30;
	private const MAX_VORSCHAU_ZEILEN = 160;

	private ?ISimpleFolder $ordner = null;

	public function __construct(
		private IRootFolder $wurzel,
		private IAppData $appData,
		private ITempManager $temp,
		private IURLGenerator $urls,
	) {
	}

	// ---------- Datei finden ----------

	/** @throws WerkzeugFehler */
	public function datei(string $uid, string $pfad, int $id): File {
		$basis = $this->wurzel->getUserFolder($uid);
		try {
			if ($id > 0) {
				$k = $basis->getFirstNodeById($id);
				if ($k === null) {
					throw new NotFoundException();
				}
			} else {
				$p = trim(str_replace('\\', '/', $pfad));
				if ($p === '' || preg_match('#(^|/)\.\.(/|$)#', $p) === 1) {
					throw new WerkzeugFehler('Give the path or the file id of the file.');
				}
				$k = $basis->get(ltrim($p, '/'));
			}
		} catch (NotFoundException $e) {
			throw new WerkzeugFehler('File not found.');
		}
		if (!$k instanceof File) {
			throw new WerkzeugFehler('That is not a file.');
		}
		if (!$k->isReadable()) {
			throw new WerkzeugFehler('File not found.');
		}
		return $k;
	}

	public function link(File $d): string {
		return $this->urls->linkToRouteAbsolute('files.viewcontroller.showFile', ['fileid' => $d->getId()]);
	}

	// ---------- Vorschlag ----------

	/**
	 * Prüft die Änderung und baut die Vorschau; geändert wird hier nichts. Der neue Inhalt (bei Text) liegt danach in $neu.
	 *
	 * @param list<array{alt: string, neu: string}>|null $ersetzungen
	 * @return array{art: string, vorschau: array<string, mixed>, ersetzungen: list<array{alt: string, neu: string}>, neu: ?string}
	 * @throws WerkzeugFehler
	 */
	public function pruefen(File $d, ?string $inhalt, ?array $ersetzungen): array {
		if (!$d->isUpdateable()) {
			throw new WerkzeugFehler('The user may not change this file (read only). Offer to create a revised copy instead.');
		}
		$endung = strtolower(pathinfo($d->getName(), PATHINFO_EXTENSION));
		$ersetzungen = self::ersetzungenPruefen($ersetzungen);
		if (in_array($endung, self::TEXT, true) || str_starts_with($d->getMimeType(), 'text/')) {
			if ($d->getSize() > self::MAX_TEXT) {
				throw new WerkzeugFehler('The file is too large to change here (more than 1 MB).');
			}
			$alt = mb_convert_encoding($d->getContent(), 'UTF-8', 'UTF-8');
			if ($inhalt !== null && $ersetzungen === []) {
				$neu = $inhalt;
			} elseif ($ersetzungen !== []) {
				$neu = $alt;
				$zaehler = [];
				foreach ($ersetzungen as $i => $r) {
					$n = substr_count($neu, $r['alt']);
					if ($n === 0) {
						throw new WerkzeugFehler('Replacement ' . ($i + 1) . ': the text "' . mb_substr($r['alt'], 0, 80) . '" does not occur in the file. Read the file again and copy the passage exactly.');
					}
					$neu = str_replace($r['alt'], $r['neu'], $neu);
					$zaehler[] = $n;
				}
			} else {
				throw new WerkzeugFehler('Give either "inhalt" (the complete new content) or "ersetzungen".');
			}
			if (strlen($neu) > self::MAX_TEXT) {
				throw new WerkzeugFehler('The new content is too large (more than 1 MB).');
			}
			if ($neu === $alt) {
				throw new WerkzeugFehler('The new content is the same as the current one. Nothing to change.');
			}
			return ['art' => 'text', 'vorschau' => self::diff($alt, $neu), 'ersetzungen' => $ersetzungen, 'neu' => $neu];
		}
		if (in_array($endung, self::OFFICE, true)) {
			if ($ersetzungen === []) {
				throw new WerkzeugFehler('For ' . strtoupper($endung) . ' files give "ersetzungen": a list of {alt, neu}, each "alt" an exact passage from one paragraph or cell. '
					. 'To restructure the whole document, create a revised copy instead.');
			}
			if ($d->getSize() > self::MAX_OFFICE) {
				throw new WerkzeugFehler('The file is too large to change here.');
			}
			[, $treffer] = $this->officeErsetzen($d, $endung, $ersetzungen);
			$liste = [];
			foreach ($ersetzungen as $i => $r) {
				if ($treffer[$i]['anzahl'] === 0) {
					throw new WerkzeugFehler('Replacement ' . ($i + 1) . ': the text "' . mb_substr($r['alt'], 0, 80) . '" was not found within one paragraph or cell. '
						. 'Copy the passage exactly from the file text; a passage may not span two paragraphs.');
				}
				$liste[] = ['alt' => $r['alt'], 'neu' => $r['neu'], 'anzahl' => $treffer[$i]['anzahl'], 'vorher' => $treffer[$i]['vorher'], 'nachher' => $treffer[$i]['nachher']];
			}
			return ['art' => 'office', 'vorschau' => ['ersetzungen' => $liste], 'ersetzungen' => $ersetzungen, 'neu' => null];
		}
		throw new WerkzeugFehler('Files of this type cannot be changed here. Text files and Word, Excel, PowerPoint or OpenDocument files can.');
	}

	/** @return list<array{alt: string, neu: string}> */
	private static function ersetzungenPruefen(?array $liste): array {
		$aus = [];
		foreach ((array)$liste as $r) {
			if (!is_array($r) || !is_string($r['alt'] ?? null) || !is_string($r['neu'] ?? null)) {
				continue;
			}
			if ($r['alt'] === '' || mb_strlen($r['alt']) > 4000 || mb_strlen($r['neu']) > 8000) {
				throw new WerkzeugFehler('Each replacement needs a non-empty "alt" (at most 4000 characters) and a "neu" (at most 8000).');
			}
			$aus[] = ['alt' => $r['alt'], 'neu' => $r['neu']];
		}
		if (count($aus) > self::MAX_ERSETZUNGEN) {
			throw new WerkzeugFehler('At most ' . self::MAX_ERSETZUNGEN . ' replacements at once.');
		}
		return $aus;
	}

	// ---------- Übernehmen und zurücknehmen ----------

	/**
	 * Schreibt die Änderung. Vorher: Stand der Datei gleich wie beim Vorschlag (etag), sonst 'veraltet'.
	 *
	 * @param array<string, mixed> $v gespeicherter Vorschlag (datei, etag, art, ersetzungen)
	 * @return array{ergebnis: string, etag?: string}
	 */
	public function anwenden(string $uid, int $anfrageId, array $v): array {
		try {
			$d = $this->datei($uid, '', (int)$v['datei']);
		} catch (WerkzeugFehler $e) {
			return ['ergebnis' => 'nicht_gefunden'];
		}
		if ($d->getEtag() !== (string)$v['etag']) {
			return ['ergebnis' => 'veraltet'];
		}
		if (!$d->isUpdateable()) {
			return ['ergebnis' => 'nicht_erlaubt'];
		}
		$altBytes = $d->getContent();
		if ($v['art'] === 'text') {
			$neu = $this->lesenAppData($anfrageId . '.neu');
			if ($neu === null) {
				return ['ergebnis' => 'veraltet'];
			}
		} else {
			$endung = strtolower(pathinfo($d->getName(), PATHINFO_EXTENSION));
			try {
				[$neu] = $this->officeErsetzen($d, $endung, (array)$v['ersetzungen']);
			} catch (WerkzeugFehler $e) {
				return ['ergebnis' => 'veraltet'];
			}
		}
		$this->schreibenAppData($anfrageId . '.alt', $altBytes);
		$d->putContent($neu);
		$this->loeschenAppData($anfrageId . '.neu');
		return ['ergebnis' => 'ok', 'etag' => $d->getEtag()];
	}

	/** @param array<string, mixed> $v gespeicherter Vorschlag mit etag_neu */
	public function zuruecknehmen(string $uid, int $anfrageId, array $v): string {
		try {
			$d = $this->datei($uid, '', (int)$v['datei']);
		} catch (WerkzeugFehler $e) {
			return 'nicht_gefunden';
		}
		if ($d->getEtag() !== (string)($v['etag_neu'] ?? '')) {
			return 'veraltet';
		}
		$alt = $this->lesenAppData($anfrageId . '.alt');
		if ($alt === null || !$d->isUpdateable()) {
			return 'veraltet';
		}
		$d->putContent($alt);
		$this->loeschenAppData($anfrageId . '.alt');
		return 'ok';
	}

	public function neuMerken(int $anfrageId, string $inhalt): void {
		$this->schreibenAppData($anfrageId . '.neu', $inhalt);
	}

	/** Kopien zu Anfragen löschen (aufgeräumt oder entschieden) */
	public function vergessen(int $anfrageId): void {
		$this->loeschenAppData($anfrageId . '.neu');
		$this->loeschenAppData($anfrageId . '.alt');
	}

	/** Kopien älter als $sekunden löschen (Hintergrund-Job) */
	public function aufraeumen(int $sekunden): void {
		try {
			$ordner = $this->ordner();
		} catch (\Throwable $e) {
			return;
		}
		$grenze = time() - $sekunden;
		foreach ($ordner->getDirectoryListing() as $datei) {
			if ($datei->getMTime() < $grenze) {
				$datei->delete();
			}
		}
	}

	private function ordner(): ISimpleFolder {
		if ($this->ordner === null) {
			try {
				$this->ordner = $this->appData->getFolder('aenderungen');
			} catch (NotFoundException $e) {
				$this->ordner = $this->appData->newFolder('aenderungen');
			}
		}
		return $this->ordner;
	}

	private function schreibenAppData(string $name, string $inhalt): void {
		$o = $this->ordner();
		$datei = $o->fileExists($name) ? $o->getFile($name) : $o->newFile($name);
		$datei->putContent($inhalt);
	}

	private function lesenAppData(string $name): ?string {
		try {
			return $this->ordner()->getFile($name)->getContent();
		} catch (\Throwable $e) {
			return null;
		}
	}

	private function loeschenAppData(string $name): void {
		try {
			$o = $this->ordner();
			if ($o->fileExists($name)) {
				$o->getFile($name)->delete();
			}
		} catch (\Throwable $e) {
			// schon weg
		}
	}

	// ---------- Vorschau für Text: Zeilen-Diff ----------

	/** @return array{entfernt: int, hinzu: int, bloecke: list<array{alt: int, neu: int, zeilen: list<array{0: string, 1: string}>}>, gekuerzt: bool} */
	public static function diff(string $alt, string $neu): array {
		$a = explode("\n", str_replace("\r\n", "\n", $alt));
		$b = explode("\n", str_replace("\r\n", "\n", $neu));
		$vorne = 0;
		while ($vorne < count($a) && $vorne < count($b) && $a[$vorne] === $b[$vorne]) {
			$vorne++;
		}
		$hinten = 0;
		while ($hinten < count($a) - $vorne && $hinten < count($b) - $vorne && $a[count($a) - 1 - $hinten] === $b[count($b) - 1 - $hinten]) {
			$hinten++;
		}
		$mitteA = array_slice($a, $vorne, count($a) - $vorne - $hinten);
		$mitteB = array_slice($b, $vorne, count($b) - $vorne - $hinten);
		$ops = [];   // [typ, zeile] mit typ '=', '-', '+'
		for ($i = 0; $i < $vorne; $i++) {
			$ops[] = ['=', $a[$i]];
		}
		if (count($mitteA) * count($mitteB) <= 250000) {
			foreach (self::lcs($mitteA, $mitteB) as $op) {
				$ops[] = $op;
			}
		} else {
			foreach ($mitteA as $z) {
				$ops[] = ['-', $z];
			}
			foreach ($mitteB as $z) {
				$ops[] = ['+', $z];
			}
		}
		for ($i = count($a) - $hinten; $i < count($a); $i++) {
			$ops[] = ['=', $a[$i]];
		}
		// Blöcke mit zwei Zeilen Umgebung
		$entfernt = 0;
		$hinzu = 0;
		$geaendert = [];
		foreach ($ops as $i => $op) {
			if ($op[0] !== '=') {
				$geaendert[] = $i;
				$op[0] === '-' ? $entfernt++ : $hinzu++;
			}
		}
		$zeigen = [];
		foreach ($geaendert as $i) {
			for ($j = max(0, $i - 2); $j <= min(count($ops) - 1, $i + 2); $j++) {
				$zeigen[$j] = true;
			}
		}
		$bloecke = [];
		$block = null;
		$zA = 1;
		$zB = 1;
		$gezeigt = 0;
		$gekuerzt = false;
		foreach ($ops as $i => $op) {
			if (isset($zeigen[$i])) {
				if ($block === null) {
					$block = ['alt' => $zA, 'neu' => $zB, 'zeilen' => []];
				}
				if ($gezeigt < self::MAX_VORSCHAU_ZEILEN) {
					$block['zeilen'][] = [$op[0], mb_substr($op[1], 0, 400)];
					$gezeigt++;
				} else {
					$gekuerzt = true;
				}
			} elseif ($block !== null) {
				$bloecke[] = $block;
				$block = null;
			}
			if ($op[0] !== '+') {
				$zA++;
			}
			if ($op[0] !== '-') {
				$zB++;
			}
		}
		if ($block !== null) {
			$bloecke[] = $block;
		}
		return ['entfernt' => $entfernt, 'hinzu' => $hinzu, 'bloecke' => $bloecke, 'gekuerzt' => $gekuerzt];
	}

	/**
	 * @param list<string> $a
	 * @param list<string> $b
	 * @return list<array{0: string, 1: string}>
	 */
	private static function lcs(array $a, array $b): array {
		$n = count($a);
		$m = count($b);
		$l = array_fill(0, $n + 1, array_fill(0, $m + 1, 0));
		for ($i = $n - 1; $i >= 0; $i--) {
			for ($j = $m - 1; $j >= 0; $j--) {
				$l[$i][$j] = $a[$i] === $b[$j] ? $l[$i + 1][$j + 1] + 1 : max($l[$i + 1][$j], $l[$i][$j + 1]);
			}
		}
		$ops = [];
		$i = 0;
		$j = 0;
		while ($i < $n && $j < $m) {
			if ($a[$i] === $b[$j]) {
				$ops[] = ['=', $a[$i]];
				$i++;
				$j++;
			} elseif ($l[$i + 1][$j] >= $l[$i][$j + 1]) {
				$ops[] = ['-', $a[$i++]];
			} else {
				$ops[] = ['+', $b[$j++]];
			}
		}
		while ($i < $n) {
			$ops[] = ['-', $a[$i++]];
		}
		while ($j < $m) {
			$ops[] = ['+', $b[$j++]];
		}
		return $ops;
	}

	// ---------- Office: Ersetzen im Text eines Absatzes ----------

	/**
	 * Wendet die Ersetzungen auf eine Kopie der Datei an.
	 *
	 * @param list<array{alt: string, neu: string}> $ersetzungen
	 * @return array{0: string, 1: list<array{anzahl: int, vorher: string, nachher: string}>} neuer Inhalt der Datei, Treffer je Ersetzung
	 * @throws WerkzeugFehler
	 */
	private function officeErsetzen(File $d, string $endung, array $ersetzungen): array {
		if (!class_exists(\ZipArchive::class)) {
			throw new WerkzeugFehler('Office files cannot be changed on this server.');
		}
		$temp = $this->temp->getTemporaryFile('.' . $endung);
		if ($temp === false) {
			throw new WerkzeugFehler('No temporary space.');
		}
		try {
			$quelle = $d->fopen('r');
			$ziel = fopen($temp, 'wb');
			if (!$quelle || !$ziel) {
				throw new WerkzeugFehler('The file could not be read.');
			}
			stream_copy_to_stream($quelle, $ziel);
			fclose($quelle);
			fclose($ziel);
			$zip = new \ZipArchive();
			if ($zip->open($temp) !== true) {
				throw new WerkzeugFehler('The file is damaged or not a real ' . strtoupper($endung) . ' file.');
			}
			$treffer = array_fill(0, count($ersetzungen), ['anzahl' => 0, 'vorher' => '', 'nachher' => '']);
			[$teile, $absatzTag, $textTag, $ns] = self::aufbau($zip, $endung);
			$summe = 0;
			foreach ($teile as $teil) {
				$stat = $zip->statName($teil);
				if ($stat === false) {
					continue;
				}
				$summe += (int)$stat['size'];
				if ((int)$stat['size'] > self::MAX_TEIL || $summe > self::MAX_ENTPACKT) {
					throw new WerkzeugFehler('This file is too large to change here. Tell the user to change it in the office editor.');
				}
				$xml = $zip->getFromName($teil);
				if ($xml === false) {
					continue;
				}
				$doc = new \DOMDocument();
				$doc->preserveWhiteSpace = true;
				if (!@$doc->loadXML($xml, LIBXML_NONET | LIBXML_PARSEHUGE)) {
					continue;
				}
				$geaendert = false;
				$xp = new \DOMXPath($doc);
				foreach ($ns as $p => $uri) {
					$xp->registerNamespace($p, $uri);
				}
				$absaetze = $xp->query('//' . implode(' | //', $absatzTag));
				if ($absaetze === false) {
					continue;
				}
				foreach ($absaetze as $absatz) {
					foreach ($ersetzungen as $i => $r) {
						$n = self::imAbsatz($xp, $absatz, $absatzTag, $textTag, $r['alt'], $r['neu'], $treffer[$i]);
						if ($n > 0) {
							$geaendert = true;
							$treffer[$i]['anzahl'] += $n;
						}
					}
				}
				if ($geaendert) {
					$zip->addFromString($teil, (string)$doc->saveXML());
				}
			}
			$zip->close();
			$inhalt = file_get_contents($temp);
			if ($inhalt === false) {
				throw new WerkzeugFehler('The file could not be written.');
			}
			return [$inhalt, $treffer];
		} finally {
			@unlink($temp);
		}
	}

	/**
	 * Welche Teile der ZIP-Datei Text enthalten und wie Absätze und Textstücke heißen.
	 *
	 * @return array{0: list<string>, 1: list<string>, 2: string|null, 3: array<string, string>}
	 */
	private static function aufbau(\ZipArchive $zip, string $endung): array {
		$namen = [];
		for ($i = 0; $i < $zip->numFiles; $i++) {
			$namen[] = (string)$zip->getNameIndex($i);
		}
		$w = ['w' => 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'];
		$a = ['a' => 'http://schemas.openxmlformats.org/drawingml/2006/main'];
		$x = ['x' => 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'];
		$o = ['text' => 'urn:oasis:names:tc:opendocument:xmlns:text:1.0'];
		return match ($endung) {
			'docx' => [array_values(array_filter($namen, static fn (string $n): bool => preg_match('#^word/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$#', $n) === 1)), ['w:p'], 'w:t', $w],
			'pptx' => [array_values(array_filter($namen, static fn (string $n): bool => preg_match('#^ppt/(slides/slide\d+|notesSlides/notesSlide\d+)\.xml$#', $n) === 1)), ['a:p'], 'a:t', $a],
			'xlsx' => [array_values(array_filter($namen, static fn (string $n): bool => $n === 'xl/sharedStrings.xml')), ['x:si'], 'x:t', $x],
			default => [array_values(array_filter($namen, static fn (string $n): bool => in_array($n, ['content.xml', 'styles.xml'], true))), ['text:p', 'text:h'], null, $o],
		};
	}

	/**
	 * Ersetzt alle Vorkommen von $alt im Text eines Absatzes. Das Format übernimmt das Textstück, in dem $alt beginnt; die folgenden
	 * Textstücke verlieren den ersetzten Teil.
	 *
	 * @param list<string> $absatzTag
	 * @param array{anzahl: int, vorher: string, nachher: string} $treffer (vorher/nachher: Ausschnitt beim ersten Treffer)
	 */
	private static function imAbsatz(\DOMXPath $xp, \DOMNode $absatz, array $absatzTag, ?string $textTag, string $alt, string $neu, array &$treffer): int {
		$anzahl = 0;
		for ($runde = 0; $runde < 50; $runde++) {
			$stuecke = self::stuecke($xp, $absatz, $absatzTag, $textTag);
			$voll = implode('', array_map(static fn (\DOMText $t): string => $t->data, $stuecke));
			$pos = strpos($voll, $alt);
			if ($pos === false) {
				return $anzahl;
			}
			if ($treffer['vorher'] === '' && $anzahl === 0 && $treffer['anzahl'] === 0) {
				$vor = mb_substr(substr($voll, 0, $pos), -60);
				$nach = mb_substr(substr($voll, $pos + strlen($alt)), 0, 60);
				$treffer['vorher'] = $vor . '[[' . $alt . ']]' . $nach;
				$treffer['nachher'] = $vor . '[[' . $neu . ']]' . $nach;
			}
			$ende = $pos + strlen($alt);
			$offset = 0;
			$erstes = true;
			foreach ($stuecke as $t) {
				$laenge = strlen($t->data);
				$von = $offset;
				$bis = $offset + $laenge;
				$offset = $bis;
				if ($bis <= $pos || $von >= $ende) {
					continue;
				}
				$a = max(0, $pos - $von);
				$b = min($laenge, $ende - $von);
				if ($erstes) {
					$t->data = substr($t->data, 0, $a) . $neu . substr($t->data, $b);
					$erstes = false;
					self::leerzeichenBehalten($t);
				} else {
					$t->data = substr($t->data, 0, $a) . substr($t->data, $b);
					self::leerzeichenBehalten($t);
				}
			}
			$anzahl++;
			if ($alt === $neu || str_contains($neu, $alt)) {
				// sonst fände die nächste Runde den neuen Text wieder: nur einmal je Absatz
				return $anzahl;
			}
		}
		return $anzahl;
	}

	/**
	 * Die Textstücke eines Absatzes in Lesereihenfolge (ohne die von Absätzen, die darin stecken).
	 *
	 * @param list<string> $absatzTag
	 * @return list<\DOMText>
	 */
	private static function stuecke(\DOMXPath $xp, \DOMNode $absatz, array $absatzTag, ?string $textTag): array {
		$liste = [];
		$lokal = array_map(static fn (string $t): string => substr($t, (int)strpos($t, ':') + 1), $absatzTag);
		$knoten = $textTag !== null ? $xp->query('.//' . $textTag . '/text()', $absatz) : $xp->query('.//text()', $absatz);
		if ($knoten === false) {
			return [];
		}
		foreach ($knoten as $t) {
			if (!$t instanceof \DOMText) {
				continue;
			}
			// gehört der Text zu einem tieferen Absatz (Textfeld, Fußnote)? Dann nicht hier
			$p = $t->parentNode;
			$eigen = true;
			while ($p !== null && !$p->isSameNode($absatz)) {
				if ($p instanceof \DOMElement && in_array($p->localName, $lokal, true)) {
					$eigen = false;
					break;
				}
				$p = $p->parentNode;
			}
			if ($eigen) {
				$liste[] = $t;
			}
		}
		return $liste;
	}

	/** Word verschluckt Leerzeichen am Rand eines w:t ohne xml:space="preserve" */
	private static function leerzeichenBehalten(\DOMText $t): void {
		$el = $t->parentNode;
		if ($el instanceof \DOMElement && $el->localName === 't' && $el->namespaceURI === 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
			&& $t->data !== trim($t->data)) {
			$el->setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
		}
	}
}
