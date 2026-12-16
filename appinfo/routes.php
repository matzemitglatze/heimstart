<?php

declare(strict_types=1);

// Speichert die Einstellungen der Startseite (ausgeblendete Apps, Gruppen, Reihenfolge) je Konto
return [
	'routes' => [
		['name' => 'layout#speichern', 'url' => '/layout', 'verb' => 'POST'],
	],
];
