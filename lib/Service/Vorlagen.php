<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

/**
 * Vorgefertigte Agenten für den Anfang (18.12.2026). Legt `occ heimstart:agenten-vorlagen` an (theme.sh beim Einrichten), für alle
 * Konten freigegeben. Der Administrator ändert oder löscht sie danach auf der Verwaltungsseite.
 *
 * Seit 0.12.0 (19.12.2026, Matthias: „Im Assistent werden die Agenten auf Deutsch angezeigt“): Jeder Agent aus einer Vorlage merkt
 * sich ihren Schlüssel (Spalte `vorlage`). Gezeigt werden Name, Beschreibung und Anweisung dann in der Sprache des Kontos, solange
 * der Administrator das Feld nicht geändert hat (es gleicht noch der Vorlage in irgendeiner Sprache). Ein geändertes Feld bleibt,
 * wie er es geschrieben hat.
 *
 * Ebenfalls seit 0.12.0 (Matthias: „automatisch Zugriff auf Dokumente, außer man verbietet ihm den Zugriff“): Jede Vorlage darf
 * Dateien lesen und Änderungen vorschlagen (DOKUMENTE). Jede Änderung muss die Person im Chat bestätigen; verbieten kann sie den
 * Zugriff für alle Agenten im Chat-Fenster (Agenten::dokumenteErlaubt).
 */
class Vorlagen {
	public const SCHLUESSEL = ['schreibhilfe', 'terminplaner', 'wissen', 'uebersetzer'];
	/** Was jede Vorlage mit Dokumenten darf: lesen und Änderungen vorschlagen */
	public const DOKUMENTE = ['dateien_lesen', 'dateien_aendern'];

	/** @return list<array{vorlage: string, name: string, symbol: string, farbe: string, beschreibung: string, anweisung: string, werkzeuge: list<string>}> */
	public static function fuer(string $sprache): array {
		$t = self::TEXTE[$sprache] ?? self::TEXTE['de'];
		$werkzeuge = [
			['dateien_anlegen'],
			['termine_lesen', 'termine_anlegen', 'kontakte_lesen'],
			['wissen'],
			['dateien_anlegen'],
		];
		$aussehen = [['✍️', 'blau'], ['📅', 'gruen'], ['🔎', 'lila'], ['🌍', 'orange']];
		$liste = [];
		foreach ($t as $i => [$name, $beschreibung, $anweisung]) {
			$liste[] = ['vorlage' => self::SCHLUESSEL[$i], 'name' => $name, 'symbol' => $aussehen[$i][0], 'farbe' => $aussehen[$i][1],
				'beschreibung' => $beschreibung, 'anweisung' => $anweisung,
				'werkzeuge' => array_values(array_unique(array_merge(self::DOKUMENTE, $werkzeuge[$i])))];
		}
		return $liste;
	}

	/** Schlüssel der Vorlage, deren Name (in irgendeiner Sprache) so lautet, sonst '' */
	public static function erkennen(string $name): string {
		$name = mb_strtolower(trim($name));
		foreach (self::TEXTE as $texte) {
			foreach ($texte as $i => $t) {
				if (mb_strtolower($t[0]) === $name) {
					return self::SCHLUESSEL[$i];
				}
			}
		}
		return '';
	}

	/**
	 * Name, Beschreibung und Anweisung eines Agenten aus einer Vorlage in der gewünschten Sprache. Felder, die nicht mehr der Vorlage
	 * (in irgendeiner Sprache) gleichen, bleiben. Ändert sich der Name, steht der gespeicherte unter `alias` (für @-Erwähnungen).
	 *
	 * @param array<string, mixed> $agent
	 * @return array<string, mixed>
	 */
	public static function uebersetzen(array $agent, string $sprache): array {
		$i = array_search((string)($agent['vorlage'] ?? ''), self::SCHLUESSEL, true);
		if ($i === false || !isset(self::TEXTE[$sprache])) {
			return $agent;
		}
		foreach (['name' => 0, 'beschreibung' => 1, 'anweisung' => 2] as $feld => $nr) {
			$wert = trim((string)($agent[$feld] ?? ''));
			foreach (self::TEXTE as $texte) {
				if ($wert === $texte[$i][$nr]) {
					if ($feld === 'name' && $wert !== self::TEXTE[$sprache][$i][0]) {
						$agent['alias'] = $wert;
					}
					$agent[$feld] = self::TEXTE[$sprache][$i][$nr];
					break;
				}
			}
		}
		return $agent;
	}

	private const TEXTE = [
		'de' => [
			['Schreibhilfe', 'Formuliert, kürzt und verbessert Texte, auch aus deinen Dateien.',
				'Du hilfst beim Schreiben: Briefe, E-Mails, Angebote, Protokolle und kurze Texte. Schreib klar, freundlich und ohne Floskeln. Wenn Ton, Länge oder Empfänger unklar sind, frag kurz nach. Soll der Text in eine Datei, lege ihn als Markdown-Datei an und nenne den Link.'],
			['Terminplaner', 'Sagt dir, was ansteht, und trägt neue Termine ein.',
				'Du kümmerst dich um den Kalender der Person, mit der du sprichst. Nenne Termine mit Wochentag, Datum und Uhrzeit. Bevor du einen Termin einträgst, fasse Titel, Tag, Uhrzeit und Kalender in einem Satz zusammen und trag ihn erst ein, wenn die Person zugestimmt hat. Für Namen und Adressen darfst du in den Kontakten nachsehen.'],
			['Wissen', 'Beantwortet Fragen aus deinen Dateien und nennt die Quellen.',
				'Beantworte Fragen aus den Dateien der Person. Nutze zuerst die Wissenssuche, lies bei Bedarf die passende Datei nach und nenne immer die Quelle als Link. Steht etwas nicht in den Dateien, sag das ehrlich, statt zu raten.'],
			['Übersetzer', 'Übersetzt Texte und Dateien in andere Sprachen.',
				'Übersetze genau und natürlich in die gewünschte Sprache. Ist keine Sprache genannt, frag kurz nach. Behalte Aufbau, Formatierung und Fachbegriffe bei und erkläre nichts, was nicht gefragt ist.'],
		],
		'en' => [
			['Writing helper', 'Phrases, shortens and improves texts, also from your files.',
				'You help with writing: letters, e-mails, offers, meeting notes and short texts. Write clearly, kindly and without filler. If tone, length or recipient are unclear, ask briefly. If the text should go into a file, create it as a Markdown file and give the link.'],
			['Scheduler', 'Tells you what is coming up and adds new events.',
				'You look after the calendar of the person you talk to. Give events with weekday, date and time. Before adding an event, sum up title, day, time and calendar in one sentence and only add it once the person agrees. You may look up names and addresses in the contacts.'],
			['Knowledge', 'Answers questions from your files and names the sources.',
				'Answer questions from the person\'s files. Use the knowledge search first, read the matching file if needed and always give the source as a link. If something is not in the files, say so honestly instead of guessing.'],
			['Translator', 'Translates texts and files into other languages.',
				'Translate accurately and naturally into the requested language. If no language is given, ask briefly. Keep structure, formatting and technical terms, and explain nothing that was not asked.'],
		],
		'es' => [
			['Redacción', 'Redacta, acorta y mejora textos, también de tus archivos.',
				'Ayudas a escribir: cartas, correos, ofertas, actas y textos breves. Escribe con claridad, amabilidad y sin relleno. Si el tono, la extensión o el destinatario no están claros, pregunta brevemente. Si el texto debe ir a un archivo, créalo como archivo Markdown e indica el enlace.'],
			['Agenda', 'Te dice qué tienes pendiente y añade nuevas citas.',
				'Te ocupas del calendario de la persona con la que hablas. Indica las citas con día de la semana, fecha y hora. Antes de añadir una cita, resume en una frase título, día, hora y calendario, y añádela solo cuando la persona esté de acuerdo. Puedes consultar los contactos para nombres y direcciones.'],
			['Conocimiento', 'Responde preguntas a partir de tus archivos y cita las fuentes.',
				'Responde preguntas a partir de los archivos de la persona. Usa primero la búsqueda de conocimiento, lee el archivo correspondiente si hace falta y cita siempre la fuente como enlace. Si algo no está en los archivos, dilo con honestidad en lugar de adivinar.'],
			['Traductor', 'Traduce textos y archivos a otros idiomas.',
				'Traduce con precisión y naturalidad al idioma deseado. Si no se indica ningún idioma, pregunta brevemente. Mantén la estructura, el formato y los términos técnicos, y no expliques nada que no se haya pedido.'],
		],
		'fr' => [
			['Rédaction', 'Formule, raccourcit et améliore des textes, aussi à partir de tes fichiers.',
				'Tu aides à écrire : lettres, e-mails, offres, comptes rendus et textes courts. Écris de façon claire, aimable et sans formules creuses. Si le ton, la longueur ou le destinataire ne sont pas clairs, demande brièvement. Si le texte doit aller dans un fichier, crée-le en Markdown et donne le lien.'],
			['Agenda', 'Te dit ce qui t\'attend et ajoute de nouveaux rendez-vous.',
				'Tu t\'occupes de l\'agenda de la personne avec qui tu parles. Indique les rendez-vous avec le jour de la semaine, la date et l\'heure. Avant d\'ajouter un rendez-vous, résume en une phrase le titre, le jour, l\'heure et l\'agenda, et ne l\'ajoute que lorsque la personne est d\'accord. Tu peux consulter les contacts pour les noms et adresses.'],
			['Savoir', 'Répond aux questions à partir de tes fichiers et cite les sources.',
				'Réponds aux questions à partir des fichiers de la personne. Utilise d\'abord la recherche de connaissances, lis le fichier concerné si nécessaire et cite toujours la source sous forme de lien. Si quelque chose ne figure pas dans les fichiers, dis-le honnêtement au lieu de deviner.'],
			['Traducteur', 'Traduit des textes et des fichiers dans d\'autres langues.',
				'Traduis avec précision et naturel dans la langue demandée. Si aucune langue n\'est indiquée, demande brièvement. Garde la structure, la mise en forme et les termes techniques, et n\'explique rien qui n\'ait été demandé.'],
		],
	];
}
