<?php

declare(strict_types=1);

namespace OCA\Heimstart\Listeners;

use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IConfig;
use OCP\User\Events\UserCreatedEvent;

/**
 * Neues Konto (0.12.0, 19.12.2026): Alles soll nach der eigenen Firma aussehen, nicht nach Nextcloud. Deck legt beim ersten
 * Öffnen ein Brett „Willkommen bei Nextcloud Deck!“ an und hat dafür keinen Schalter für alle; es fragt nur je Konto die
 * Einstellung deck/firstRun ab. Die steht hier gleich auf „no“. (Beispieldateien und Talk-Beispiele schaltet theme.sh ab.)
 */
class UserCreatedListener implements IEventListener {
	public function __construct(private IConfig $config) {
	}

	public function handle(Event $event): void {
		if (!$event instanceof UserCreatedEvent) {
			return;
		}
		try {
			$this->config->setUserValue($event->getUser()->getUID(), 'deck', 'firstRun', 'no');
		} catch (\Throwable $e) {
			// nie das Anlegen eines Kontos stören
		}
	}
}
