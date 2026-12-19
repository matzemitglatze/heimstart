<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCP\DB\Exception as DbException;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;
use Psr\Log\LoggerInterface;

/**
 * KI-Nutzung je Konto und Tag (0.13.0) für die Kontenübersicht der Administratoren: wie viele Anfragen (Fragen an einen Agenten, im Chat
 * oder als wiederkehrende Aufgabe; Agentenlauf::antworten und Antworten des Assistenten über OpenClaw) und wie viele Tokens (jeder Aufruf
 * des Sprachmodells, Sprachmodell::runde; eine Frage mit Werkzeugen braucht mehrere). Über OpenClaw sieht Nextcloud keine Tokens.
 * Nur Mengen, nie Inhalte; Tag in der Zeitzone des Servers.
 */
class Nutzung {
	/** So lange bleiben die Zahlen (Tage) */
	public const TAGE = 400;

	public function __construct(
		private IDBConnection $db,
		private LoggerInterface $logger,
	) {
	}

	public function zaehlen(string $konto, int $anfragen = 1, int $ein = 0, int $aus = 0): void {
		if ($konto === '') {
			return;
		}
		$tag = (int)date('Ymd');
		try {
			if ($this->erhoehen($konto, $tag, $anfragen, $ein, $aus) > 0) {
				return;
			}
			try {
				$qb = $this->db->getQueryBuilder();
				$qb->insert('hs_nutzung')->values([
					'konto' => $qb->createNamedParameter($konto),
					'tag' => $qb->createNamedParameter($tag, IQueryBuilder::PARAM_INT),
					'anfragen' => $qb->createNamedParameter(max(0, $anfragen), IQueryBuilder::PARAM_INT),
					'ein' => $qb->createNamedParameter(max(0, $ein), IQueryBuilder::PARAM_INT),
					'aus' => $qb->createNamedParameter(max(0, $aus), IQueryBuilder::PARAM_INT),
				])->executeStatement();
			} catch (DbException $e) {
				if ($e->getReason() !== DbException::REASON_UNIQUE_CONSTRAINT_VIOLATION) {
					throw $e;
				}
				$this->erhoehen($konto, $tag, $anfragen, $ein, $aus);   // gleichzeitig angelegt: dann eben erhöhen
			}
		} catch (\Throwable $e) {
			// Zählen darf nie eine Antwort scheitern lassen (etwa vor dem Update der Datenbank)
			$this->logger->info('heimstart: KI-Nutzung nicht gezählt: ' . $e->getMessage());
		}
	}

	private function erhoehen(string $konto, int $tag, int $anfragen, int $ein, int $aus): int {
		$qb = $this->db->getQueryBuilder();
		$qb->update('hs_nutzung')
			->set('anfragen', $qb->createFunction('anfragen + ' . max(0, $anfragen)))
			->set('ein', $qb->createFunction('ein + ' . max(0, $ein)))
			->set('aus', $qb->createFunction('aus + ' . max(0, $aus)))
			->where($qb->expr()->eq('konto', $qb->createNamedParameter($konto)))
			->andWhere($qb->expr()->eq('tag', $qb->createNamedParameter($tag, IQueryBuilder::PARAM_INT)));
		return $qb->executeStatement();
	}

	/**
	 * Summen je Konto ab einem Tag.
	 *
	 * @return array<string, array{anfragen: int, tokens: int}>
	 */
	public function summen(int $seitTag): array {
		$qb = $this->db->getQueryBuilder();
		$qb->select('konto')
			->selectAlias($qb->func()->sum('anfragen'), 'anfragen')
			->selectAlias($qb->func()->sum('ein'), 'ein')
			->selectAlias($qb->func()->sum('aus'), 'aus')
			->from('hs_nutzung')
			->where($qb->expr()->gte('tag', $qb->createNamedParameter($seitTag, IQueryBuilder::PARAM_INT)))
			->groupBy('konto');
		$ergebnis = $qb->executeQuery();
		$liste = [];
		while ($z = $ergebnis->fetch()) {
			$liste[(string)$z['konto']] = ['anfragen' => (int)$z['anfragen'], 'tokens' => (int)$z['ein'] + (int)$z['aus']];
		}
		$ergebnis->closeCursor();
		return $liste;
	}

	public function aufraeumen(): void {
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_nutzung')
			->where($qb->expr()->lt('tag', $qb->createNamedParameter((int)date('Ymd', time() - self::TAGE * 86400), IQueryBuilder::PARAM_INT)))
			->executeStatement();
	}

	public function loeschenVon(string $konto): void {
		$qb = $this->db->getQueryBuilder();
		$qb->delete('hs_nutzung')->where($qb->expr()->eq('konto', $qb->createNamedParameter($konto)))->executeStatement();
	}
}
