<?php

declare(strict_types=1);

namespace OCA\Heimstart\Listeners;

use OCA\Heimstart\Service\Agenten;
use OCA\Heimstart\Service\Aufgaben;
use OCA\Heimstart\Service\Chats;
use OCA\Heimstart\Service\Nutzung;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\User\Events\UserDeletedEvent;

/** Wird ein Konto gelöscht, verschwinden auch seine KI-Gespräche, wiederkehrenden Aufgaben und eigenen Agenten (vorgefertigte bleiben) */
class UserDeletedListener implements IEventListener {
	public function __construct(private Chats $chats, private Agenten $agenten, private Aufgaben $aufgaben, private Nutzung $nutzung) {
	}

	public function handle(Event $event): void {
		if ($event instanceof UserDeletedEvent) {
			$this->aufgaben->loeschenVon($event->getUser()->getUID());
			$this->chats->loeschenVon($event->getUser()->getUID());
			$this->agenten->loeschenVon($event->getUser()->getUID());
			$this->nutzung->loeschenVon($event->getUser()->getUID());
		}
	}
}
