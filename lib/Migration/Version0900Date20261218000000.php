<?php

declare(strict_types=1);

namespace OCA\Heimstart\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/**
 * Agenten im KI-Chat (18.12.2026, Matthias): vorgefertigte Agenten (vom Administrator) und eigene Agenten der Konten, zum Teilen mit
 * Gruppen. Ein Gespräch merkt sich, mit welchem Agenten es gerade spricht (hs_chats.agent), jede Antwort, wer sie geschrieben hat
 * (hs_chat_nachr.agent). Agent 0 ist der Assistent (OpenClaw), der in keiner Tabelle steht.
 */
class Version0900Date20261218000000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();

		if (!$schema->hasTable('hs_agenten')) {
			$t = $schema->createTable('hs_agenten');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true, 'length' => 20]);
			$t->addColumn('besitzer', Types::STRING, ['notnull' => true, 'length' => 64, 'default' => '']);
			$t->addColumn('vorgefertigt', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('name', Types::STRING, ['notnull' => true, 'length' => 60]);
			$t->addColumn('symbol', Types::STRING, ['notnull' => false, 'length' => 32]);
			$t->addColumn('farbe', Types::STRING, ['notnull' => false, 'length' => 16]);
			$t->addColumn('beschreibung', Types::STRING, ['notnull' => false, 'length' => 255]);
			$t->addColumn('anweisung', Types::TEXT, ['notnull' => false]);
			$t->addColumn('werkzeuge', Types::STRING, ['notnull' => false, 'length' => 255]);
			$t->addColumn('freigabe', Types::TEXT, ['notnull' => false]);
			$t->addColumn('motor', Types::STRING, ['notnull' => true, 'length' => 16, 'default' => 'nextcloud']);
			$t->addColumn('ziel', Types::STRING, ['notnull' => false, 'length' => 100]);
			$t->addColumn('erstellt', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('geaendert', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['besitzer'], 'hs_agenten_besitzer_idx');
		}

		foreach (['hs_chats', 'hs_chat_nachr'] as $name) {
			if ($schema->hasTable($name)) {
				$t = $schema->getTable($name);
				if (!$t->hasColumn('agent')) {
					$t->addColumn('agent', Types::BIGINT, ['notnull' => false, 'length' => 20]);
				}
			}
		}

		return $schema;
	}
}
