<?php

declare(strict_types=1);

namespace OCA\Heimstart\Command;

use OCA\Heimstart\Service\Agenten;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * occ heimstart:agenten-vorlagen [--sprache de|en|es|fr] [--fehlende]
 *
 * Legt die vorgefertigten Agenten für den Anfang an (Schreibhilfe, Terminplaner, Wissen, Übersetzer), für alle Konten freigegeben.
 * Ohne --fehlende nur, wenn es noch keine vorgefertigten Agenten gibt (theme.sh ruft das bei jedem Lauf auf, ohne etwas zu verdoppeln).
 */
class AgentenVorlagen extends Command {
	public function __construct(private Agenten $agenten) {
		parent::__construct();
	}

	protected function configure(): void {
		$this->setName('heimstart:agenten-vorlagen')
			->setDescription('Vorgefertigte Agenten für den KI-Chat anlegen (nur wenn es noch keine gibt)')
			->addOption('sprache', null, InputOption::VALUE_REQUIRED, 'de, en, es oder fr', 'de')
			->addOption('fehlende', null, InputOption::VALUE_NONE, 'jede Vorlage anlegen, deren Name noch fehlt');
	}

	protected function execute(InputInterface $input, OutputInterface $output): int {
		$sprache = substr((string)$input->getOption('sprache'), 0, 2);
		$n = $this->agenten->vorlagenAnlegen(in_array($sprache, ['de', 'en', 'es', 'fr'], true) ? $sprache : 'de', (bool)$input->getOption('fehlende'));
		$output->writeln($n > 0 ? $n . ' vorgefertigte Agenten angelegt' : 'Vorgefertigte Agenten sind schon da');
		return 0;
	}
}
