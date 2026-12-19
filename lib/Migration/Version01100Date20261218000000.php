<?php

declare(strict_types=1);

namespace OCA\Heimstart\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

/**
 * Wiederkehrende Aufgaben (heimstart 0.11.0, 19.12.2026, Matthias): „Jeden Morgen einen Bericht über Nachrichten zur Datensicherheit“.
 * - hs_aufgaben: je Aufgabe Konto, Agent, Text, Rhythmus (taeglich, werktags, woechentlich, monatlich), Tag (Wochentag 1–7 oder Tag des Monats
 *   1–28), Uhrzeit in der Zeitzone des Kontos, das Gespräch, in das die Ergebnisse kommen, und wann sie das nächste Mal dran ist.
 *   laeuft: seit wann ein Lauf sie hält (Sperre gegen doppelte Läufe), fehler: Fehlschläge in Folge (ab 3 pausiert sie), privat: der Text
 *   stammt aus einem Gespräch mit Daten aus der Cloud (strenger Schutz, siehe Service/Aufgaben.php).
 * - hs_chats.ungelesen: Ein Gespräch hat ein neues Ergebnis, das die Person noch nicht gesehen hat (Punkt am Chat-Symbol).
 */
class Version01100Date20261218000000 extends SimpleMigrationStep {
	public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
		/** @var ISchemaWrapper $schema */
		$schema = $schemaClosure();

		if (!$schema->hasTable('hs_aufgaben')) {
			$t = $schema->createTable('hs_aufgaben');
			$t->addColumn('id', Types::BIGINT, ['autoincrement' => true, 'notnull' => true, 'length' => 20]);
			$t->addColumn('uid', Types::STRING, ['notnull' => true, 'length' => 64]);
			$t->addColumn('agent', Types::BIGINT, ['notnull' => true, 'length' => 20, 'default' => 0]);
			$t->addColumn('titel', Types::STRING, ['notnull' => true, 'length' => 200, 'default' => '']);
			$t->addColumn('text', Types::TEXT, ['notnull' => false]);
			$t->addColumn('rhythmus', Types::STRING, ['notnull' => true, 'length' => 16, 'default' => 'taeglich']);
			$t->addColumn('tag', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('zeit', Types::STRING, ['notnull' => true, 'length' => 5, 'default' => '07:00']);
			$t->addColumn('aktiv', Types::SMALLINT, ['notnull' => true, 'default' => 1]);
			$t->addColumn('chat_id', Types::BIGINT, ['notnull' => false, 'length' => 20]);
			$t->addColumn('naechster', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('letzter', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('letzter_status', Types::STRING, ['notnull' => false, 'length' => 16]);
			$t->addColumn('fehler', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('privat', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			$t->addColumn('laeuft', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('erstellt', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->addColumn('geaendert', Types::BIGINT, ['notnull' => true, 'default' => 0, 'length' => 20]);
			$t->setPrimaryKey(['id']);
			$t->addIndex(['uid'], 'hs_aufgaben_uid_idx');
			$t->addIndex(['aktiv', 'naechster'], 'hs_aufgaben_faellig_idx');
		}

		if ($schema->hasTable('hs_chats')) {
			$t = $schema->getTable('hs_chats');
			if (!$t->hasColumn('ungelesen')) {
				$t->addColumn('ungelesen', Types::SMALLINT, ['notnull' => true, 'default' => 0]);
			}
		}

		return $schema;
	}
}
