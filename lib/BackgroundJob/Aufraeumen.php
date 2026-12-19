<?php

declare(strict_types=1);

namespace OCA\Heimstart\BackgroundJob;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Aenderungen;
use OCA\Heimstart\Service\Aufgaben;
use OCA\Heimstart\Service\Chats;
use OCA\Heimstart\Service\Nutzung;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\BackgroundJob\IJob;
use OCP\BackgroundJob\TimedJob;
use OCP\IAppConfig;
use Psr\Log\LoggerInterface;

/**
 * Löscht alte KI-Gespräche, damit sich kein Datenmüll anstaut (17.12.2026, Matthias): einmal am Tag. Nicht archivierte Gespräche
 * nach `chat_tage_aktiv` Tagen ohne neue Nachricht (Vorgabe 30), archivierte nach `chat_tage_archiv` Tagen (Vorgabe 90); 0 = nie.
 * Seit 0.10.0 auch die Kopien für „Rückgängig“ bei Dateiänderungen der Agenten nach 7 Tagen (die Versionen der Datei bleiben).
 * Seit 0.11.0 bleiben Gespräche, in die eine wiederkehrende Aufgabe schreibt.
 * Seit 0.13.0 auch die Zahlen der KI-Nutzung (hs_nutzung) nach 400 Tagen.
 */
class Aufraeumen extends TimedJob {
	public function __construct(
		ITimeFactory $zeit,
		private Chats $chats,
		private Aenderungen $aenderungen,
		private Aufgaben $aufgaben,
		private Nutzung $nutzung,
		private IAppConfig $config,
		private LoggerInterface $logger,
	) {
		parent::__construct($zeit);
		$this->setInterval(24 * 3600);
		$this->setTimeSensitivity(IJob::TIME_INSENSITIVE);
	}

	protected function run($argument): void {
		$aktiv = $this->config->getValueInt(Application::APP_ID, 'chat_tage_aktiv', 30);
		$archiv = $this->config->getValueInt(Application::APP_ID, 'chat_tage_archiv', 90);
		$n = $this->chats->aufraeumen($aktiv, $archiv, $this->aufgaben->chatIds());
		if ($n > 0) {
			$this->logger->info('heimstart: ' . $n . ' alte KI-Gespräche gelöscht');
		}
		$this->aenderungen->aufraeumen(7 * 86400);
		$this->nutzung->aufraeumen();   // Zahlen der KI-Nutzung nach 400 Tagen (0.13.0)
	}
}
