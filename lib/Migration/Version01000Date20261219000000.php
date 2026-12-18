<?php

declare(strict_types=1);

namespace OCA\Heimstart\Migration;

use Closure;
use OCA\Heimstart\AppInfo\Application;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\IAppConfig;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/**
 * Agenten 0.10.0 (18.12.2026, Matthias):
 * - hs_agenten.internet ('aus', 'liste', 'alle') und hs_agenten.seiten (erlaubte Seiten bei 'liste', je Zeile eine Domain)
 * - hs_anfragen: was ein Agent im Gespräch anfragt und die Person entscheidet. art 'recht' (ein Recht, das ihm fehlt) oder 'aenderung'
 *   (Vorschlag, eine bestehende Datei zu ändern; geändert wird erst nach „Übernehmen“). inhalt ist JSON, status siehe Service/Anfragen.php.
 */
class Version01000Date20261219000000 extends SimpleMigrationStep {
	public function __construct(
		private IAppConfig $config,
	) {
	}

	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();

		if ($schema->hasTable('hs_agenten')) {
			$t = $schema->getTable('hs_agenten');
			if (!$t->hasColumn('internet')) {
				$t->addColumn('internet', Types::STRING, ['notnull' => true, 'length' => 8, 'default' => 'aus']);
			}
			if (!$t->hasColumn('seiten')) {
				$t->addColumn('seiten', Types::TEXT, ['notnull' => false]);
			}
		}

		if (!$schema->hasTable('hs_anfragen')) {
			$t = $schema->createTable('hs_anfragen');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true, 'length' => 20]);
			$t->addColumn('chat_id', Types::BIGINT, ['notnull' => true, 'length' => 20]);
			$t->addColumn('nachricht_id', Types::BIGINT, ['notnull' => false, 'length' => 20]);
			$t->addColumn('uid', Types::STRING, ['notnull' => true, 'length' => 64]);
			$t->addColumn('agent', Types::BIGINT, ['notnull' => true, 'length' => 20, 'default' => 0]);
			$t->addColumn('art', Types::STRING, ['notnull' => true, 'length' => 16]);
			$t->addColumn('inhalt', Types::TEXT, ['notnull' => false]);
			$t->addColumn('status', Types::STRING, ['notnull' => true, 'length' => 16, 'default' => 'offen']);
			$t->addColumn('umfang', Types::STRING, ['notnull' => false, 'length' => 16]);
			$t->addColumn('erstellt', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('entschieden', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['chat_id'], 'hs_anfragen_chat_idx');
			$t->addIndex(['uid'], 'hs_anfragen_uid_idx');
		}

		return $schema;
	}

	/**
	 * Hat der Administrator die Werkzeuge für eigene Agenten schon einmal gespeichert, kennt die Liste das neue „Dateien ändern“ nicht.
	 * Es fragt vor jeder Änderung nach, darum gilt es wie die anderen als erlaubt. Internet bleibt aus (eigene Einstellung agenten_internet).
	 */
	public function postSchemaChange(IOutput $output, Closure $schemaClosure, array $options): void {
		if ($this->config->hasKey(Application::APP_ID, 'agenten_werkzeuge')) {
			$liste = array_filter(array_map('trim', explode(',', $this->config->getValueString(Application::APP_ID, 'agenten_werkzeuge', ''))));
			if (in_array('dateien_anlegen', $liste, true) && !in_array('dateien_aendern', $liste, true)) {
				$liste[] = 'dateien_aendern';
				$this->config->setValueString(Application::APP_ID, 'agenten_werkzeuge', implode(',', $liste));
			}
		}
	}
}
