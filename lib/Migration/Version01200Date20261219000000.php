<?php

declare(strict_types=1);

namespace OCA\Heimstart\Migration;

use Closure;
use OCA\Heimstart\Service\Vorlagen;
use OCP\DB\ISchemaWrapper;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\DB\Types;
use OCP\IDBConnection;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/**
 * heimstart 0.12.0 (19.12.2026, Wünsche von Matthias):
 * - hs_agenten.vorlage: aus welcher Vorlage ein vorgefertigter Agent stammt (schreibhilfe, terminplaner, wissen, uebersetzer). Dann zeigt
 *   der Chat ihn in der Sprache des Kontos (Vorlagen::uebersetzen). Bestehende Agenten werden am Namen erkannt.
 * - Vorgefertigte Agenten (Unterbau Nextcloud) bekommen Zugriff auf Dokumente: Dateien lesen und Änderungen vorschlagen
 *   (Vorlagen::DOKUMENTE). Jede Änderung bestätigt die Person; verbieten kann sie den Zugriff im Chat-Fenster. Eigene Agenten der Konten
 *   bleiben, wie ihre Besitzer sie eingestellt haben.
 */
class Version01200Date20261219000000 extends SimpleMigrationStep {
	public function __construct(
		private IDBConnection $db,
	) {
	}

	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();
		if ($schema->hasTable('hs_agenten')) {
			$t = $schema->getTable('hs_agenten');
			if (!$t->hasColumn('vorlage')) {
				$t->addColumn('vorlage', Types::STRING, ['notnull' => false, 'length' => 32]);
			}
		}
		return $schema;
	}

	public function postSchemaChange(IOutput $output, Closure $schemaClosure, array $options): void {
		$qb = $this->db->getQueryBuilder();
		$qb->select('id', 'name', 'werkzeuge', 'motor', 'vorlage')->from('hs_agenten')
			->where($qb->expr()->eq('vorgefertigt', $qb->createNamedParameter(1, IQueryBuilder::PARAM_INT)));
		$ergebnis = $qb->executeQuery();
		$zeilen = $ergebnis->fetchAll();
		$ergebnis->closeCursor();
		foreach ($zeilen as $z) {
			$werte = [];
			if ((string)($z['vorlage'] ?? '') === '') {
				$schluessel = Vorlagen::erkennen((string)$z['name']);
				if ($schluessel !== '') {
					$werte['vorlage'] = $schluessel;
				}
			}
			if ((string)$z['motor'] !== 'openclaw') {
				$alt = array_values(array_filter(explode(',', (string)($z['werkzeuge'] ?? ''))));
				$neu = array_values(array_unique(array_merge($alt, Vorlagen::DOKUMENTE)));
				if ($neu !== $alt) {
					$werte['werkzeuge'] = implode(',', $neu);
				}
			}
			if ($werte === []) {
				continue;
			}
			$u = $this->db->getQueryBuilder();
			$u->update('hs_agenten');
			foreach ($werte as $spalte => $wert) {
				$u->set($spalte, $u->createNamedParameter($wert));
			}
			$u->where($u->expr()->eq('id', $u->createNamedParameter((int)$z['id'], IQueryBuilder::PARAM_INT)));
			$u->executeStatement();
			$output->info('heimstart: Agent ' . $z['id'] . ' angepasst (' . implode(', ', array_keys($werte)) . ')');
		}
	}
}
