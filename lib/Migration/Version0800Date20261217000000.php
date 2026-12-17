<?php

declare(strict_types=1);

namespace OCA\Heimstart\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/**
 * KI-Chat in der Kopfleiste (17.12.2026): Gespräche und ihre Nachrichten. Jedes Gespräch gehört einem Konto, kann archiviert werden und
 * wird nach der eingestellten Zeit automatisch gelöscht (BackgroundJob/Aufraeumen.php).
 */
class Version0800Date20261217000000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();

		if (!$schema->hasTable('hs_chats')) {
			$tabelle = $schema->createTable('hs_chats');
			$tabelle->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true, 'length' => 20]);
			$tabelle->addColumn('uid', Types::STRING, ['notnull' => true, 'length' => 64]);
			$tabelle->addColumn('titel', Types::STRING, ['notnull' => false, 'length' => 200]);
			$tabelle->addColumn('sitzung', Types::STRING, ['notnull' => true, 'length' => 40]);
			$tabelle->addColumn('erstellt', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$tabelle->addColumn('aktiv_seit', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$tabelle->addColumn('archiviert', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$tabelle->addColumn('kontext_stand', Types::STRING, ['notnull' => false, 'length' => 255]);
			$tabelle->setPrimaryKey(['id']);
			$tabelle->addIndex(['uid', 'archiviert', 'aktiv_seit'], 'hs_chats_uid_idx');
			$tabelle->addIndex(['aktiv_seit'], 'hs_chats_alt_idx');
		}

		if (!$schema->hasTable('hs_chat_nachr')) {
			$tabelle = $schema->createTable('hs_chat_nachr');
			$tabelle->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true, 'length' => 20]);
			$tabelle->addColumn('chat_id', Types::BIGINT, ['notnull' => true, 'length' => 20]);
			$tabelle->addColumn('rolle', Types::STRING, ['notnull' => true, 'length' => 12]);
			$tabelle->addColumn('inhalt', Types::TEXT, ['notnull' => false]);
			$tabelle->addColumn('status', Types::STRING, ['notnull' => true, 'length' => 12, 'default' => 'fertig']);
			$tabelle->addColumn('kontext', Types::TEXT, ['notnull' => false]);
			$tabelle->addColumn('erstellt', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$tabelle->setPrimaryKey(['id']);
			$tabelle->addIndex(['chat_id'], 'hs_chat_nachr_chat_idx');
		}

		return $schema;
	}
}
