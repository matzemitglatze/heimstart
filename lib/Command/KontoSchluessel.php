<?php

declare(strict_types=1);

namespace OCA\Heimstart\Command;

use OCA\Heimstart\Service\Sprachmodell;
use OCP\IUserManager;
use OCP\Server;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * occ heimstart:konto-schluessel <konto> [--loeschen]   (der Schlüssel kommt über die Standardeingabe, nie als Argument)
 *
 * Eigener LiteLLM-Key für ein Konto (0.12.0, 19.12.2026): Agenten, Erklärungen und Aufgaben dieses Kontos laufen damit (Sprachmodell.php),
 * und die App „OpenAI and LocalAI integration“ (Nextcloud-Assistent, Context Chat, Zusammenfassen …) bekommt ihn als persönlichen Schlüssel
 * für jeden ihrer Dienste, der auf denselben Server zeigt wie die Agenten. Der Befehl prüft den Schlüssel vorher (/v1/models) und gibt ihn nie aus.
 * Erzeugt wird er auf lightmeup: server/cloud/ki_schluessel_konto.sh.
 */
class KontoSchluessel extends Command {
	public function __construct(
		private Sprachmodell $modell,
		private IUserManager $nutzer,
	) {
		parent::__construct();
	}

	protected function configure(): void {
		$this->setName('heimstart:konto-schluessel')
			->setDescription('Eigenen Schlüssel für das Sprachmodell eines Kontos eintragen (Standardeingabe) oder löschen')
			->addArgument('konto', InputArgument::REQUIRED, 'Kennung des Kontos')
			->addOption('loeschen', null, InputOption::VALUE_NONE, 'Eigenen Schlüssel entfernen; dann gilt wieder der der Cloud');
	}

	protected function execute(InputInterface $input, OutputInterface $output): int {
		$uid = (string)$input->getArgument('konto');
		if ($this->nutzer->get($uid) === null) {
			$output->writeln('<error>Konto gibt es nicht: ' . $uid . '</error>');
			return 1;
		}
		if ($input->getOption('loeschen')) {
			$this->modell->kontoKeyLoeschen($uid);
			$n = $this->integration($uid, '');
			$output->writeln('Eigener Schlüssel von ' . $uid . ' entfernt (heimstart' . ($n > 0 ? ', ' . $n . ' Dienst(e) der KI-Integration' : '') . ')');
			return 0;
		}
		if (!$this->modell->konfiguriert()) {
			$output->writeln('<error>Das Sprachmodell der Agenten ist nicht eingerichtet (agenten_url, agenten_key)</error>');
			return 1;
		}
		$key = trim((string)fgets(STDIN));
		if ($key === '' || strlen($key) > 300 || preg_match('/\s/', $key) === 1) {
			$output->writeln('<error>Kein gültiger Schlüssel auf der Standardeingabe</error>');
			return 1;
		}
		$probe = $this->modell->pruefen($this->modell->url(), $key);
		if ($probe['ergebnis'] !== 'ok' || !in_array($this->modell->modell(), $probe['modelle'], true)) {
			$output->writeln('<error>Schlüssel nicht eingetragen: LiteLLM antwortet ' . $probe['ergebnis']
				. ($probe['ergebnis'] === 'ok' ? ' (Modell ' . $this->modell->modell() . ' fehlt für diesen Schlüssel)' : '') . '</error>');
			return 1;
		}
		$this->modell->kontoKeySetzen($uid, $key);
		$n = $this->integration($uid, $key);
		$output->writeln('Eigener Schlüssel für ' . $uid . ' eingetragen: heimstart' . ($n > 0 ? ' und ' . $n . ' Dienst(e) der KI-Integration' : ' (KI-Integration: kein passender Dienst)'));
		return 0;
	}

	/** Schlüssel in der App integration_openai für jeden Dienst auf demselben Server setzen ('' = löschen). Gibt die Zahl der Dienste zurück. */
	private function integration(string $uid, string $key): int {
		$klasse = '\\OCA\\OpenAi\\Service\\ServicesService';
		if (!class_exists($klasse)) {
			return 0;
		}
		$ziel = strtolower((string)parse_url($this->modell->url(), PHP_URL_HOST)) . ':' . (int)(parse_url($this->modell->url(), PHP_URL_PORT) ?? 0);
		$n = 0;
		try {
			$dienste = Server::get($klasse);
			foreach ($dienste->getServices() as $d) {
				$url = (string)$d->getRequestUrl();
				$hier = strtolower((string)parse_url($url, PHP_URL_HOST)) . ':' . (int)(parse_url($url, PHP_URL_PORT) ?? 0);
				if ($hier !== $ziel || $d->usesBasicAuth()) {
					continue;
				}
				$dienste->setUserCredentials($uid, $d->getId(), ['api_key' => $key]);
				$n++;
			}
		} catch (\Throwable $e) {
			return $n;
		}
		return $n;
	}
}
