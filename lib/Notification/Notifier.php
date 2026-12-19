<?php

declare(strict_types=1);

namespace OCA\Heimstart\Notification;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Chats;
use OCP\IURLGenerator;
use OCP\Notification\AlreadyProcessedException;
use OCP\Notification\INotification;
use OCP\Notification\INotifier;
use OCP\Notification\UnknownNotificationException;

/**
 * Benachrichtigungen der wiederkehrenden Aufgaben (0.11.0, 19.12.2026): fertig, diesmal gescheitert, pausiert. Im Browser ersetzt das
 * Chat-Symbol die Glocke (dort zeigt ein Punkt neue Ergebnisse), die Benachrichtigung erreicht vor allem Handy und Desktop-Programm.
 * Der Link öffnet das Gespräch der Aufgabe (chat.js liest #hs-chat-<id>). Gibt es das Gespräch nicht mehr, verschwindet die Benachrichtigung.
 */
class Notifier implements INotifier {
	private const TEXTE = [
		'de' => ['name' => 'KI-Chat', 'fertig' => '„{titel}“ ist fertig', 'fertig_m' => '{agent} hat die wiederkehrende Aufgabe erledigt. Das Ergebnis steht im Chat.',
			'fehler' => '„{titel}“ hat diesmal nicht geklappt', 'fehler_m' => '{agent} konnte die Aufgabe nicht erledigen. Beim nächsten Termin versucht er es wieder.',
			'pausiert' => '„{titel}“ ist pausiert', 'pausiert_fehler' => 'Die Aufgabe ist dreimal hintereinander gescheitert. Im Chat unter „Aufgaben“ kannst du sie wieder starten.',
			'pausiert_agent' => 'Den Agenten dieser Aufgabe gibt es für dich nicht mehr. Im Chat unter „Aufgaben“ kannst du einen anderen wählen.'],
		'en' => ['name' => 'AI chat', 'fertig' => '“{titel}” is ready', 'fertig_m' => '{agent} has done the recurring task. The result is in the chat.',
			'fehler' => '“{titel}” did not work this time', 'fehler_m' => '{agent} could not do the task. It will try again at the next scheduled time.',
			'pausiert' => '“{titel}” is paused', 'pausiert_fehler' => 'The task failed three times in a row. You can restart it in the chat under “Tasks”.',
			'pausiert_agent' => 'The agent of this task is no longer available to you. You can choose another one in the chat under “Tasks”.'],
		'es' => ['name' => 'Chat de IA', 'fertig' => '«{titel}» está listo', 'fertig_m' => '{agent} ha hecho la tarea periódica. El resultado está en el chat.',
			'fehler' => '«{titel}» no ha funcionado esta vez', 'fehler_m' => '{agent} no pudo hacer la tarea. Lo volverá a intentar en la próxima fecha.',
			'pausiert' => '«{titel}» está en pausa', 'pausiert_fehler' => 'La tarea ha fallado tres veces seguidas. Puedes reanudarla en el chat, en «Tareas».',
			'pausiert_agent' => 'El agente de esta tarea ya no está disponible para ti. Puedes elegir otro en el chat, en «Tareas».'],
		'fr' => ['name' => 'Chat IA', 'fertig' => '« {titel} » est prêt', 'fertig_m' => '{agent} a fait la tâche récurrente. Le résultat est dans le chat.',
			'fehler' => "« {titel} » n'a pas marché cette fois", 'fehler_m' => "{agent} n'a pas pu faire la tâche. Il réessaiera à la prochaine échéance.",
			'pausiert' => '« {titel} » est en pause', 'pausiert_fehler' => 'La tâche a échoué trois fois de suite. Tu peux la relancer dans le chat, sous « Tâches ».',
			'pausiert_agent' => "L'agent de cette tâche n'est plus disponible pour toi. Tu peux en choisir un autre dans le chat, sous « Tâches »."],
	];

	public function __construct(
		private IURLGenerator $urls,
		private Chats $chats,
	) {
	}

	public function getID(): string {
		return Application::APP_ID;
	}

	public function getName(): string {
		return self::TEXTE['de']['name'];
	}

	public function prepare(INotification $notification, string $languageCode): INotification {
		if ($notification->getApp() !== Application::APP_ID || !in_array($notification->getSubject(), ['aufgabe_fertig', 'aufgabe_fehler', 'aufgabe_pausiert'], true)) {
			throw new UnknownNotificationException();
		}
		$chatId = (int)$notification->getObjectId();
		if ($notification->getObjectType() !== 'chat' || $this->chats->holen($notification->getUser(), $chatId) === null) {
			throw new AlreadyProcessedException();
		}
		$tab = self::TEXTE[substr($languageCode, 0, 2)] ?? self::TEXTE['en'];
		$p = $notification->getSubjectParameters();
		$ersetzen = static fn (string $t): string => strtr($t, ['{titel}' => (string)($p['titel'] ?? ''), '{agent}' => (string)($p['agent'] ?? '')]);
		$art = substr($notification->getSubject(), 8);
		$notification->setParsedSubject($ersetzen($tab[$art]));
		$notification->setParsedMessage($ersetzen($tab[$art === 'pausiert' ? 'pausiert_' . (($p['grund'] ?? '') === 'agent' ? 'agent' : 'fehler') : $art . '_m']));
		$notification->setIcon($this->urls->getAbsoluteURL($this->urls->imagePath(Application::APP_ID, 'chat-dunkel.svg')));
		$notification->setLink(self::link($this->urls, $chatId));
		return $notification;
	}

	/** Startseite mit dem Gespräch: chat.js öffnet es beim Laden (#hs-chat-<id>) */
	public static function link(IURLGenerator $urls, int $chatId): string {
		try {
			$basis = $urls->linkToRouteAbsolute('dashboard.dashboard.index');
		} catch (\Throwable $e) {
			$basis = $urls->getAbsoluteURL('/');
		}
		return $basis . '#hs-chat-' . $chatId;
	}
}
