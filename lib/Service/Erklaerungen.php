<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

/**
 * Erklärungen zu den Rechten der Agenten (heimstart 0.10.0, 18.12.2026, Matthias: „?-Button, in dem ein Agent in einem interaktiven
 * Popup-Chat erklärt, was diese Auswahlmöglichkeit bedeutet“).
 *
 * Die festen Texte stehen in daten/erklaerungen.json (de, en, es, fr): Die Oberfläche zeigt sie sofort, ohne Wartezeit. Fragen dazu
 * beantwortet das Sprachmodell, aber nur aus diesen Texten: Eine erfundene Antwort („Ja, er kann auch Mails schicken“) wäre bei Rechten
 * gefährlich. Ohne Werkzeuge, mit niedriger Denkstufe, nichts wird gespeichert.
 */
class Erklaerungen {
	public const SPRACHEN = ['de', 'en', 'es', 'fr'];
	private const MAX_FRAGE = 500;
	private const MAX_VERLAUF = 10;

	private ?array $daten = null;

	public function __construct(
		private Sprachmodell $modell,
	) {
	}

	/** @return array<string, array{titel: string, text: string, mehr: string, fragen: list<string>}> */
	private function alle(string $sprache): array {
		if ($this->daten === null) {
			$json = json_decode((string)file_get_contents(__DIR__ . '/../../daten/erklaerungen.json'), true);
			$this->daten = is_array($json['sprachen'] ?? null) ? $json['sprachen'] : [];
		}
		return $this->daten[in_array($sprache, self::SPRACHEN, true) ? $sprache : 'en'] ?? [];
	}

	/**
	 * Für die Oberfläche: Titel, Text und Fragen je Thema ({o} = Ordnername).
	 *
	 * @return array<string, array{titel: string, text: string, fragen: list<string>}>
	 */
	public function themen(string $sprache, string $ordner): array {
		$aus = [];
		foreach ($this->alle($sprache) as $id => $t) {
			$aus[$id] = ['titel' => $t['titel'], 'text' => str_replace('{o}', $ordner, $t['text']), 'fragen' => $t['fragen']];
		}
		return $aus;
	}

	/**
	 * Eine Frage zu einem Thema beantworten, nur aus den festen Texten.
	 *
	 * @param list<array{rolle: string, text: string}> $verlauf bisherige Fragen und Antworten im Fenster
	 * @throws \RuntimeException
	 */
	public function erklaeren(string $thema, string $frage, array $verlauf, string $sprache, string $ordner, ?string $konto = null): string {
		$alle = $this->alle($sprache);
		if (!isset($alle[$thema])) {
			throw new \InvalidArgumentException('thema');
		}
		$frage = trim(mb_substr($frage, 0, self::MAX_FRAGE));
		if ($frage === '') {
			throw new \InvalidArgumentException('frage');
		}
		$fakten = [];
		foreach ($alle as $id => $t) {
			$fakten[] = '## ' . $t['titel'] . ($id === $thema ? ' (the setting the user asks about)' : '') . "\n"
				. str_replace('{o}', $ordner, $t['text']) . "\n" . str_replace('{o}', $ordner, $t['mehr']);
		}
		$namen = ['de' => 'German', 'en' => 'English', 'es' => 'Spanish', 'fr' => 'French'];
		$system = 'You are the help next to the setting “' . $alle[$thema]['titel'] . '” in the agent settings of a Nextcloud cloud. '
			. 'People ask what a permission of an AI agent means. Answer ONLY from the facts below; they are complete and correct. '
			. 'If the facts do not answer the question, say so plainly and suggest asking the administrator of the cloud. Never guess, never invent features, '
			. 'never promise more safety or more abilities than the facts say. You cannot change settings yourself.' . "\n"
			. 'Answer in ' . ($namen[$sprache] ?? 'the language of the question') . ' (or the language of the question), in two to four short sentences, simple words, '
			. 'no headings, no lists unless they really help. Address the person informally (du/tú/tu) in German, Spanish and French.' . "\n\n"
			. "Facts:\n" . implode("\n\n", $fakten);
		$nachrichten = [['role' => 'system', 'content' => $system]];
		foreach (array_slice($verlauf, -self::MAX_VERLAUF) as $n) {
			$text = trim(mb_substr((string)($n['text'] ?? ''), 0, 1500));
			if ($text !== '') {
				$nachrichten[] = ['role' => ($n['rolle'] ?? '') === 'user' ? 'user' : 'assistant', 'content' => $text];
			}
		}
		$nachrichten[] = ['role' => 'user', 'content' => $frage];
		$antwort = $this->modell->runde($nachrichten, [], false, 90, 'low', 3000, 0.3, $konto);
		if ($antwort['content'] === '') {
			throw new \RuntimeException('Leere Antwort');
		}
		return $antwort['content'];
	}
	/**
	 * Entwurf einer Anweisung für einen neuen Agenten (Knopf „Anweisung vorschlagen lassen“ im Editor). Das Modell bekommt nur Name,
	 * Kurzbeschreibung, gewählte Rechte und eine schon angefangene Anweisung; nichts wird gespeichert, der Entwurf landet nur im Textfeld.
	 *
	 * @param list<string> $rechte Namen der gewählten Rechte (in der Sprache der Oberfläche)
	 */
	public function entwurf(string $name, string $beschreibung, string $anfang, array $rechte, string $sprache, ?string $konto = null): string {
		$name = trim(mb_substr($name, 0, 40));
		$beschreibung = trim(mb_substr($beschreibung, 0, 200));
		$anfang = trim(mb_substr($anfang, 0, 2000));
		if ($name === '' && $beschreibung === '') {
			throw new \InvalidArgumentException('angaben_fehlen');
		}
		$namen = ['de' => 'German', 'en' => 'English', 'es' => 'Spanish', 'fr' => 'French'];
		$system = 'You write the instructions (system prompt) for a small AI agent in a Nextcloud cloud. The person gives the agent\'s name, '
			. 'a short description and its permissions. Write instructions addressed to the agent in second person ("You …"), in '
			. ($namen[$sprache] ?? 'English') . ', 4 to 8 short sentences, plain text without headings or lists. Say what the agent does, how it '
			. 'answers (short, clear, in the language of the person) and what it must not do (never invent facts, ask when something is unclear). '
			. 'Mention only abilities from the permission list; if the list is empty, the agent only works with what is in the conversation. '
			. 'Never promise sending mails, deleting or acting outside the permissions. If draft instructions are given, improve and complete them '
			. 'instead of starting over. Reply with the instructions only. Every single word must be ' . ($namen[$sprache] ?? 'English')
			. ' (names of products and the agent\'s name excepted): no words from other languages.';
		$angaben = "Name: " . ($name !== '' ? $name : '-') . "\nDescription: " . ($beschreibung !== '' ? $beschreibung : '-')
			. "\nPermissions: " . ($rechte ? implode(', ', array_slice(array_map(fn ($r) => mb_substr((string)$r, 0, 80), $rechte), 0, 12)) : 'none')
			. ($anfang !== '' ? "\nDraft instructions:\n" . $anfang : '');
		$antwort = $this->modell->runde([['role' => 'system', 'content' => $system], ['role' => 'user', 'content' => $angaben]], [], false, 90, 'low', 3000, 0.3, $konto);
		$text = trim((string)$antwort['content']);
		if ($text === '') {
			throw new \RuntimeException('Leere Antwort');
		}
		return mb_substr($text, 0, 8000);
	}
}
