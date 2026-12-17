<?php

declare(strict_types=1);

// Startseite: Einrichtung je Konto speichern (layout) und neue Apps laden (store); Verwaltungsseite: Freigaben pflegen
return [
	'routes' => [
		['name' => 'layout#speichern', 'url' => '/layout', 'verb' => 'POST'],
		['name' => 'store#liste', 'url' => '/store', 'verb' => 'GET'],
		['name' => 'store#installieren', 'url' => '/store/installieren', 'verb' => 'POST'],
		['name' => 'store#alle', 'url' => '/store/alle', 'verb' => 'GET'],
		['name' => 'store#freigeben', 'url' => '/store/freigabe', 'verb' => 'POST'],
	],
];
