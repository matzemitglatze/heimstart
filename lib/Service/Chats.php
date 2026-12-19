<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCP\AppFramework\Utility\ITimeFactory;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;
use OCP\Security\ISecureRandom;

/**
 * Speicher des KI-Chats: Gespräche (hs_chats) und Nachrichten (hs_chat_nachr), je Konto getrennt.
 * Jede Funktion mit Konto prüft, dass das Gespräch diesem Konto gehört.
 */
class Chats {
	private const MAX_NACHRICHTEN = 400;
	/** Eine Antwort, die nach so vielen Sekunden noch „läuft“, gilt als gescheitert (Abbruch des Servers, Zeitgrenze) */
	private const HAENGT_NACH = 900;

	public function __construct(
		private IDBConnection $db,
		private ITimeFactory $zeit,
		private ISecureRandom $zufall,
	) {
	}

	/** @return list<array{id: int, titel: string, erstellt: int, aktiv: int, archiviert: bool, agent: int|null, ungelesen: bool}> */
	public function liste(string $uid): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('id', 'titel', 'erstellt', 'aktiv_seit', 'archiviert', 'agent', 'ungelesen')
			->from('hs_chats')
			->where($qb->expr()->eq('uid', $qb->createNamedParameter($uid)))
			->orderBy('aktiv_seit', 'DESC')
			->setMaxResults(300);
		$ergebnis = $qb->executeQuery();
		$zeilen = $ergebnis->fetchAll();
		$ergebnis->closeCursor();
		return array_map(static fn (array $z): array => [
			'id' => (int)$z['id'],
			'titel' => (string)$z['titel'],
			'erstellt' => (int)$z['erstellt'],
			'aktiv' => (int)$z['aktiv_seit'],
			'archiviert' => (int)$z['archiviert'] === 1,
			'agent' => isset($z['agent']) ? (int)$z['agent'] : null,
			'ungelesen' => (int)($z['ungelesen'] ?? 0) === 1,
		], $zeilen);
	}

	/** Wie viele Gespräche haben ein neues Ergebnis einer Aufgabe, das die Person noch nicht gesehen hat? (0.11.0) */
	public function anzahlUngelesen(string $uid): int {
		$qb = $this->db->getQueryBuilder();
		$qb->select($qb->func()->count('*', 'n'))->from('hs_chats')
			->where($qb->expr()->eq('uid', $qb->createNamedParameter($uid)))
			->andWhere($qb->expr()->eq('ungelesen', $qb->createNamedParameter(1, IQueryBuilder::PARAM_INT)));
		$e = $qb->executeQuery();
		$n = (int)$e->fetchOne();
		$e->closeCursor();
		return $n;
	}

	/** @return bool war es vorher anders? */
	public function ungelesenSetzen(int $id, bool $an): bool {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_chats')
			->set('ungelesen', $qb->createNamedParameter($an ? 1 : 0, IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('ungelesen', $qb->createNamedParameter($an ? 0 : 1, IQueryBuilder::PARAM_INT)));
		return $qb->executeStatement() > 0;
	}

	/** @return array{id: int, uid: string, titel: string, sitzung: string, erstellt: int, aktiv: int, archiviert: bool, kontext_stand: string, agent: int|null, ungelesen: bool}|null */
	public function holen(string $uid, int $id): ?array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('*')->from('hs_chats')
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		$ergebnis = $qb->executeQuery();
		$z = $ergebnis->fetch();
		$ergebnis->closeCursor();
		if ($z === false) {
			return null;
		}
		return [
			'id' => (int)$z['id'],
			'uid' => (string)$z['uid'],
			'titel' => (string)$z['titel'],
			'sitzung' => (string)$z['sitzung'],
			'erstellt' => (int)$z['erstellt'],
			'aktiv' => (int)$z['aktiv_seit'],
			'archiviert' => (int)$z['archiviert'] === 1,
			'kontext_stand' => (string)($z['kontext_stand'] ?? ''),
			'agent' => isset($z['agent']) ? (int)$z['agent'] : null,
			'ungelesen' => (int)($z['ungelesen'] ?? 0) === 1,
		];
	}

	/** @param int|null $agent mit wem das Gespräch beginnt (null: Vorgabe, wird beim ersten Senden gesetzt) */
	public function neu(string $uid, ?int $agent = null): int {
		$jetzt = $this->zeit->getTime();
		$qb = $this->db->getQueryBuilder();
		$qb->insert('hs_chats')->values([
			'agent' => $qb->createNamedParameter($agent, $agent === null ? IQueryBuilder::PARAM_NULL : IQueryBuilder::PARAM_INT),
			'uid' => $qb->createNamedParameter($uid),
			'titel' => $qb->createNamedParameter(''),
			'sitzung' => $qb->createNamedParameter($this->neueSitzung()),
			'erstellt' => $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT),
			'aktiv_seit' => $qb->createNamedParameter($jetzt, IQueryBuilder::PARAM_INT),
			'archiviert' => $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT),
		]);
		$qb->executeStatement();
		return $qb->getLastInsertId();
	}

	public function neueSitzung(): string {
		return $this->zufall->generate(24, ISecureRandom::CHAR_LOWER . ISecureRandom::CHAR_DIGITS);
	}

	/** @return list<array{id: int, rolle: string, text: string, status: string, kontext: array<string, mixed>|null, zeit: int, agent: int|null}> */
	public function nachrichten(int $chatId): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('id', 'rolle', 'inhalt', 'status', 'kontext', 'erstellt', 'agent')->from('hs_chat_nachr')
			->where($qb->expr()->eq('chat_id', $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT)))
			->orderBy('id', 'DESC')
			->setMaxResults(self::MAX_NACHRICHTEN);
		$ergebnis = $qb->executeQuery();
		$zeilen = array_reverse($ergebnis->fetchAll());
		$ergebnis->closeCursor();
		return array_map(static function (array $z): array {
			$kontext = isset($z['kontext']) && $z['kontext'] !== '' ? json_decode((string)$z['kontext'], true) : null;
			return [
				'id' => (int)$z['id'],
				'rolle' => (string)$z['rolle'],
				'text' => (string)($z['inhalt'] ?? ''),
				'status' => (string)$z['status'],
				'kontext' => is_array($kontext) ? $kontext : null,
				'zeit' => (int)$z['erstellt'],
				'agent' => isset($z['agent']) ? (int)$z['agent'] : null,
			];
		}, $zeilen);
	}

	public function anzahlNachrichten(int $chatId): int {
		$qb = $this->db->getQueryBuilder();
		$qb->select($qb->func()->count('*', 'n'))->from('hs_chat_nachr')
			->where($qb->expr()->eq('chat_id', $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT)));
		$ergebnis = $qb->executeQuery();
		$n = (int)$ergebnis->fetchOne();
		$ergebnis->closeCursor();
		return $n;
	}

	/** Läuft in diesem Gespräch schon eine Antwort? (vorher alte, hängende als gescheitert markieren) */
	public function antwortLaeuft(int $chatId): bool {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_chat_nachr')
			->set('status', $qb->createNamedParameter('fehler'))
			->where($qb->expr()->eq('chat_id', $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('status', $qb->createNamedParameter('laeuft')))
			->andWhere($qb->expr()->lt('erstellt', $qb->createNamedParameter($this->zeit->getTime() - self::HAENGT_NACH, IQueryBuilder::PARAM_INT)));
		$qb->executeStatement();
		$qb = $this->db->getQueryBuilder();
		$qb->select($qb->func()->count('*', 'n'))->from('hs_chat_nachr')
			->where($qb->expr()->eq('chat_id', $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('status', $qb->createNamedParameter('laeuft')));
		$ergebnis = $qb->executeQuery();
		$n = (int)$ergebnis->fetchOne();
		$ergebnis->closeCursor();
		return $n > 0;
	}

	/**
	 * @param array<string, mixed>|null $kontext
	 * @param int|null $agent bei Antworten: welcher Agent schreibt
	 */
	public function nachrichtAnlegen(int $chatId, string $rolle, string $text, string $status, ?array $kontext, ?int $agent = null): int {
		$qb = $this->db->getQueryBuilder();
		$qb->insert('hs_chat_nachr')->values([
			'agent' => $qb->createNamedParameter($agent, $agent === null ? IQueryBuilder::PARAM_NULL : IQueryBuilder::PARAM_INT),
			'chat_id' => $qb->createNamedParameter($chatId, IQueryBuilder::PARAM_INT),
			'rolle' => $qb->createNamedParameter($rolle),
			'inhalt' => $qb->createNamedParameter($text),
			'status' => $qb->createNamedParameter($status),
			'kontext' => $qb->createNamedParameter($kontext === null ? null : json_encode($kontext, JSON_UNESCAPED_UNICODE)),
			'erstellt' => $qb->createNamedParameter($this->zeit->getTime(), IQueryBuilder::PARAM_INT),
		]);
		$qb->executeStatement();
		return $qb->getLastInsertId();
	}

	/** @param array<string, mixed>|null $kontext bei Antworten von Agenten: welche Werkzeuge sie benutzt haben ({werkzeuge: [...]}) */
	public function nachrichtSetzen(int $id, string $text, string $status, ?array $kontext = null): void {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_chat_nachr')
			->set('inhalt', $qb->createNamedParameter($text))
			->set('status', $qb->createNamedParameter($status))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		if ($kontext !== null) {
			$qb->set('kontext', $qb->createNamedParameter(json_encode($kontext, JSON_UNESCAPED_UNICODE)));
		}
		$qb->executeStatement();
	}

	/** Mit welchem Agenten das Gespräch weitergeht (Auswahl im Fenster oder der zuletzt angesprochene) */
	public function agentSetzen(string $uid, int $id, int $agent): bool {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_chats')
			->set('agent', $qb->createNamedParameter($agent, IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		return $qb->executeStatement() > 0;
	}

	/** Gespräch als benutzt markieren (rückt nach oben, kommt aus dem Archiv zurück) */
	public function beruehren(int $id, ?string $titel = null, ?string $kontextStand = null, ?string $sitzung = null): void {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_chats')
			->set('aktiv_seit', $qb->createNamedParameter($this->zeit->getTime(), IQueryBuilder::PARAM_INT))
			->set('archiviert', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)));
		if ($titel !== null) {
			$qb->set('titel', $qb->createNamedParameter($titel));
		}
		if ($kontextStand !== null) {
			$qb->set('kontext_stand', $qb->createNamedParameter($kontextStand));
		}
		if ($sitzung !== null) {
			$qb->set('sitzung', $qb->createNamedParameter($sitzung));
		}
		$qb->executeStatement();
	}

	public function archivieren(string $uid, int $id, bool $an): bool {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_chats')
			->set('archiviert', $qb->createNamedParameter($an ? 1 : 0, IQueryBuilder::PARAM_INT))
			->where($qb->expr()->eq('id', $qb->createNamedParameter($id, IQueryBuilder::PARAM_INT)))
			->andWhere($qb->expr()->eq('uid', $qb->createNamedParameter($uid)));
		return $qb->executeStatement() > 0;
	}

	public function loeschen(string $uid, int $id): bool {
		if ($this->holen($uid, $id) === null) {
			return false;
		}
		$this->loescheIds([$id]);
		return true;
	}

	/** Alles eines Kontos (wenn das Konto gelöscht wird) */
	public function loeschenVon(string $uid): void {
		$ids = array_map(static fn (array $c): int => $c['id'], $this->liste($uid));
		while ($ids !== []) {
			$this->loescheIds(array_splice($ids, 0, 100));
			if ($ids === []) {
				$ids = array_map(static fn (array $c): int => $c['id'], $this->liste($uid));
			}
		}
	}

	/**
	 * Alte Gespräche löschen: nicht archivierte nach $aktivTage ohne Nachricht, archivierte nach $archivTage. 0 Tage = nie.
	 * Gespräche, in die eine wiederkehrende Aufgabe schreibt ($behalten), bleiben (0.11.0): Eine monatliche Aufgabe fände sonst ihr Gespräch nicht mehr.
	 *
	 * @param list<int> $behalten
	 * @return int Anzahl gelöschter Gespräche
	 */
	public function aufraeumen(int $aktivTage, int $archivTage, array $behalten = []): int {
		$jetzt = $this->zeit->getTime();
		$gesamt = 0;
		foreach ([[0, $aktivTage], [1, $archivTage]] as [$archiviert, $tage]) {
			if ($tage <= 0) {
				continue;
			}
			do {
				$qb = $this->db->getQueryBuilder();
				$qb->select('id')->from('hs_chats')
					->where($qb->expr()->eq('archiviert', $qb->createNamedParameter($archiviert, IQueryBuilder::PARAM_INT)))
					->andWhere($qb->expr()->lt('aktiv_seit', $qb->createNamedParameter($jetzt - $tage * 86400, IQueryBuilder::PARAM_INT)))
					->setMaxResults(200);
				if ($behalten !== []) {
					$qb->andWhere($qb->expr()->notIn('id', $qb->createNamedParameter(array_slice($behalten, 0, 1000), IQueryBuilder::PARAM_INT_ARRAY)));
				}
				$ergebnis = $qb->executeQuery();
				$ids = array_map('intval', $ergebnis->fetchFirstColumn());
				$ergebnis->closeCursor();
				if ($ids !== []) {
					$this->loescheIds($ids);
					$gesamt += count($ids);
				}
			} while (count($ids) === 200);
		}
		return $gesamt;
	}

	/** @param list<int> $ids */
	private function loescheIds(array $ids): void {
		if ($ids === []) {
			return;
		}
		foreach (['hs_anfragen' => 'chat_id', 'hs_chat_nachr' => 'chat_id', 'hs_chats' => 'id'] as $tabelle => $spalte) {
			$qb = $this->db->getQueryBuilder();
			$qb->delete($tabelle)->where($qb->expr()->in($spalte, $qb->createNamedParameter($ids, IQueryBuilder::PARAM_INT_ARRAY)));
			$qb->executeStatement();
		}
	}
}
