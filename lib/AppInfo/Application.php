<?php

declare(strict_types=1);

namespace OCA\Heimstart\AppInfo;

use OCA\Heimstart\Listeners\BeforeTemplateRenderedListener;
use OCA\Heimstart\Listeners\UserCreatedListener;
use OCA\Heimstart\Listeners\UserDeletedListener;
use OCA\Heimstart\Notification\Notifier;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\User\Events\UserCreatedEvent;
use OCP\User\Events\UserDeletedEvent;

class Application extends App implements IBootstrap {
	public const APP_ID = 'heimstart';

	public function __construct() {
		parent::__construct(self::APP_ID);
	}

	public function register(IRegistrationContext $context): void {
		$context->registerEventListener(BeforeTemplateRenderedEvent::class, BeforeTemplateRenderedListener::class);
		// Anmeldeseite: Name und Logo der Firma (0.13.0)
		$context->registerEventListener(BeforeLoginTemplateRenderedEvent::class, BeforeTemplateRenderedListener::class);
		$context->registerEventListener(UserDeletedEvent::class, UserDeletedListener::class);
		// Neue Konten ohne Willkommens-Brett von Deck (0.12.0)
		$context->registerEventListener(UserCreatedEvent::class, UserCreatedListener::class);
		// Wiederkehrende Aufgaben melden ihr Ergebnis (0.11.0)
		$context->registerNotifierService(Notifier::class);
	}

	public function boot(IBootContext $context): void {
	}
}
