<?php

declare(strict_types=1);

namespace OCA\Heimstart\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/**
 * heimstart 0.13.0 (19.12.2026, Matthias: „Die Admins der Cloud sollen eine Übersicht der Metadaten der Konten haben“):
 * - hs_nutzung: KI-Nutzung je Konto und Tag (Anfragen an das Sprachmodell, Tokens hinein und heraus), für die Kontenübersicht. Nur Mengen,
 *   nie Inhalte. Zeilen älter als 400 Tage löscht der tägliche Aufräum-Job, die Zeilen eines gelöschten Kontos der UserDeletedListener.
 */
class Version01300Date20261219000000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();
		if (!$schema->hasTable('hs_nutzung')) {
			$t = $schema->createTable('hs_nutzung');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true, 'length' => 20]);
			$t->addColumn('konto', Types::STRING, ['notnull' => true, 'length' => 64]);
			$t->addColumn('tag', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('anfragen', Types::INTEGER, ['notnull' => true, 'default' => 0]);
			$t->addColumn('ein', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('aus', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->setPrimaryKey(['id']);
			$t->addUniqueIndex(['konto', 'tag'], 'hs_nutzung_konto_tag');
			$t->addIndex(['tag'], 'hs_nutzung_tag');
		}
		return $schema;
	}
}
