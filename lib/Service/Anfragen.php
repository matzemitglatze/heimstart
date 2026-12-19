<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCP\AppFramework\Utility\ITimeFactory;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;

/**
 * Was ein Agent im Gespräch anfragt und die Person entscheidet (heimstart 0.10.0, 18.12.2026, Tabelle hs_anfragen):
 *
 * - **Recht** (art 'recht'): Dem Agenten fehlt ein Recht, das die Person selbst hat und der Administrator für Agenten erlaubt, zum Beispiel
 *   „Termine eintragen“. Die Person erlaubt es für dieses Gespräch, bei eigenen Agenten auch dauerhaft (umfang 'immer' ändert den Agenten),
 *   oder lehnt ab. Danach macht der Agent mit der Bitte weiter (ChatController::anfrage).
 * - **Änderung** (art 'aenderung'): Vorschlag, eine bestehende Datei zu ändern (Aenderungen.php). Übernehmen schreibt sie, Rückgängig stellt
 *   den alten Stand wieder her.
 *
 * - **Aufgabe** (art 'aufgabe', seit 0.11.0): Vorschlag einer wiederkehrenden Aufgabe (Titel, Text, Rhythmus, Zeit). „Anlegen“ legt sie an.
 *
 * Status: offen → erlaubt | abgelehnt (Recht), uebernommen | verworfen | veraltet (Änderung), uebernommen → rueckgaengig,
 * angelegt | abgelehnt | veraltet (Aufgabe).
 * Offene Anfragen verfallen nach 24 Stunden (abgelaufen, nur in der Anzeige).
 */
class Anfragen {
	public const FRIST = 86400;

	public function __construct(
		private IDBConnection $db,
		private ITimeFactory $zeit,
	) {
	}

	/** @param array<string, mixed> $inhalt */
	public function anlegen(int $chatId, int $nachrichtId, string $uid, int $agent, string $art, array $inhalt): int {
		$qb = $this->db->getQueryBuilder();
		$qb->insert('hs_anfragen')->values([
			'chat_id' => $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT),
			'nachricht_id' => $qb->createNamedParameter($nachrichtId, IQueryBuilder::PARAM_INT),
			'uid' => $qb->createNamedParameter($uid),
			'agent' => $qb->createNamedParameter($agent, IQueryBuilder::PARAM_INT),
			'art' => $qb->createNamedParameter($art),
			'inhalt' => $qb->createNamedParameter(json_encode($inhalt, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)),
			'status' => $qb->createNamedParameter('offen'),
			'erstellt' => $qb->createNamedParameter($this->zeit->getTime(), IQueryBuilder::PARAM_INT),
			'entschieden' => $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT),
		]);
		$qb->executeStatement();
		return $qb->getLastInsertId();
	}

	/** @return array<string, mixed> */
	private function aus(array $z): array {
		$inhalt = json_decode((string)($z['inhalt'] ?? ''), true);
		$status = (string)$z['status'];
		if ($status === 'offen' && (int)$z['erstellt'] < $this->zeit->getTime() - self::FRIST) {
			$status = 'abgelaufen';
		}
		return [
			'id' => (int)$z['id'], 'chat' => (int)$z['chat_id'], 'nachricht' => (int)($z['nachricht_id'] ?? 0), 'uid' => (string)$z['uid'],
			'agent' => (int)$z['agent'], 'art' => (string)$z['art'], 'inhalt' => is_array($inhalt) ? $inhalt : [], 'status' => $status,
			'umfang' => (string)($z['umfang'] ?? ''), 'erstellt' => (int)$z['erstellt'],
		];
	}

	/** @return list<array<string, mixed>> */
	public function fuerChat(int $chatId): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_anfragen')
			->where($qb->expr()->eq('chat_id', $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT)))
			->orderBy('id', 'ASC')
			->setMaxResults(500);
		$e = $qb->executeQuery();
		$zeilen = $e->fetchAll();
		$e->closeCursor();
		return array_map(fn (array $z): array => $this->aus($z), $zeilen);
	}

	public function holen(string $uid, int $chatId, int $id): ?array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_anfragen')
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('chat_id', $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		$e = $qb->executeQuery();
		$z = $e->fetch();
		$e->closeCursor();
		return $z === false ? null : $this->aus($z);
	}

	/**
	 * Setzt den Status nur, wenn er noch $vorher ist (zwei Klicks gleichzeitig ändern nichts doppelt).
	 *
	 * @param array<string, mixed>|null $inhalt neuer Inhalt (null: unverändert)
	 */
	public function setzen(int $id, string $vorher, string $status, ?string $umfang = null, ?array $inhalt = null): bool {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_anfragen')
			->set('status', $qb->createNamedParameter($status))
			->set('entschieden', $qb->createNamedParameter($this->zeit->getTime(), IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('status', $qb->createNamedParameter($vorher)));
		if ($umfang !== null) {
			$qb->set('umfang', $qb->createNamedParameter($umfang));
		}
		if ($inhalt !== null) {
			$qb->set('inhalt', $qb->createNamedParameter(json_encode($inhalt, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)));
		}
		return $qb->executeStatement() > 0;
	}

	/** @return list<string> Rechte, die die Person diesem Agenten in diesem Gespräch erlaubt hat */
	public function erlaubteRechte(int $chatId, int $agent): array {
		$liste = [];
		foreach ($this->fuerChat($chatId) as $a) {
			if ($a['art'] === 'recht' && $a['agent'] === $agent && $a['status'] === 'erlaubt' && is_string($a['inhalt']['recht'] ?? null)) {
				$liste[] = $a['inhalt']['recht'];
			}
		}
		return array_values(array_unique($liste));
	}

	/** Gibt es zu diesem Recht schon eine offene Anfrage des Agenten im Gespräch? */
	public function offenesRecht(int $chatId, int $agent, string $recht): ?int {
		foreach ($this->fuerChat($chatId) as $a) {
			if ($a['art'] === 'recht' && $a['agent'] === $agent && $a['status'] === 'offen' && ($a['inhalt']['recht'] ?? '') === $recht) {
				return $a['id'];
			}
		}
		return null;
	}

	/**
	 * Für die Oberfläche: die Anfragen je Nachricht, ohne interne Angaben (etag, Ersetzungen).
	 *
	 * @param list<array<string, mixed>> $nachrichten
	 * @return list<array<string, mixed>>
	 */
	public function anhaengen(int $chatId, array $nachrichten): array {
		$je = [];
		foreach ($this->fuerChat($chatId) as $a) {
			$i = $a['inhalt'];
			$zeigen = ['id' => $a['id'], 'art' => $a['art'], 'status' => $a['status'], 'umfang' => $a['umfang'], 'agent' => $a['agent']];
			if ($a['art'] === 'recht') {
				$zeigen += ['recht' => (string)($i['recht'] ?? ''), 'grund' => (string)($i['grund'] ?? ''), 'immer' => !empty($i['immer'])];
			} elseif ($a['art'] === 'aufgabe') {
				$zeigen += ['aufgabe' => ['titel' => (string)($i['titel'] ?? ''), 'text' => (string)($i['text'] ?? ''), 'rhythmus' => (string)($i['rhythmus'] ?? ''),
					'tag' => (int)($i['tag'] ?? 0), 'zeit' => (string)($i['zeit'] ?? ''), 'id' => (int)($i['aufgabe'] ?? 0)]];
			} else {
				$zeigen += ['datei' => ['id' => (int)($i['datei'] ?? 0), 'name' => (string)($i['name'] ?? ''), 'pfad' => (string)($i['pfad'] ?? ''), 'link' => (string)($i['link'] ?? '')],
					'dateiart' => (string)($i['art'] ?? ''), 'vorschau' => $i['vorschau'] ?? null, 'zusammenfassung' => (string)($i['zusammenfassung'] ?? '')];
			}
			$je[$a['nachricht']][] = $zeigen;
		}
		foreach ($nachrichten as &$n) {
			if (isset($je[$n['id']])) {
				$n['anfragen'] = $je[$n['id']];
			}
		}
		unset($n);
		return $nachrichten;
	}

	/** @param list<int> $chatIds */
	public function loeschenFuer(array $chatIds): void {
		if ($chatIds === []) {
			return;
		}
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_anfragen')->where($qb->expr()->in('chat_id', $qb->createNamedParameter($chatIds, IQueryBuilder::PARAM_INT_ARRAY)));
		$qb->executeStatement();
	}
}
