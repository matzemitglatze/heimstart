<?php

declare(strict_types=1);

namespace OCA\Heimstart\BackgroundJob;

use OCA\Heimstart\Service\Aufgaben as AufgabenDienst;
use OCA\Heimstart\Service\Aufgabenlauf;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\BackgroundJob\IJob;
use OCP\BackgroundJob\TimedJob;
use Psr\Log\LoggerInterface;

/**
 * Wiederkehrende Aufgaben ausführen (0.11.0, 19.12.2026). Läuft bei jedem Cron-Durchgang (alle 5 Minuten), nie zweimal gleichzeitig.
 *
 * Je Durchgang höchstens 5 Aufgaben und nach 150 Sekunden keine neue mehr: Die GPU teilt sich der Chat mit, und andere Hintergrundjobs sollen
 * nicht lange warten. Was liegen bleibt, kommt im nächsten Durchgang dran. Der nächste Termin wird vor dem Lauf gesetzt: Bricht ein Lauf ab
 * (Absturz, Neustart), läuft die Aufgabe nicht in einer Schleife immer wieder.
 */
class Aufgaben extends TimedJob {
	private const JE_DURCHGANG = 5;
	private const ZEIT = 150;

	public function __construct(
		ITimeFactory $zeit,
		private AufgabenDienst $aufgaben,
		private Aufgabenlauf $lauf,
		private LoggerInterface $logger,
	) {
		parent::__construct($zeit);
		$this->setInterval(240);
		$this->setTimeSensitivity(IJob::TIME_SENSITIVE);
		$this->setAllowParallelRuns(false);
	}

	protected function run($argument): void {
		if (!$this->aufgaben->an()) {
			return;
		}
		$start = time();
		$erledigt = 0;
		foreach ($this->aufgaben->faellige(self::JE_DURCHGANG * 2) as $a) {
			if ($erledigt >= self::JE_DURCHGANG || time() - $start > self::ZEIT) {
				break;
			}
			if (!$this->aufgaben->sperren($a['id'])) {
				continue;
			}
			try {
				$this->aufgaben->naechsterSetzen($a['id'], $this->aufgaben->berechnen($a, $this->time->getTime()));
				$status = $this->lauf->ausfuehren($a);
				if ($status === 'besetzt') {
					$this->aufgaben->naechsterSetzen($a['id'], $this->time->getTime() + 300);   // im Gespräch läuft gerade eine Antwort: gleich noch einmal
				}
			} catch (\Throwable $e) {
				$this->logger->warning('heimstart: wiederkehrende Aufgabe ' . $a['id'] . ': ' . $e->getMessage());
			} finally {
				$this->aufgaben->freigeben($a['id']);
			}
			$erledigt++;
		}
	}
}
