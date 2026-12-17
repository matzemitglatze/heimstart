<?php

declare(strict_types=1);

// Startseite: Einrichtung je Konto speichern (layout) und neue Apps laden (store); Verwaltungsseite: Freigaben pflegen
return [
	'routes' => [
		['name' => 'layout#speichern', 'url' => '/layout', 'verb' => 'POST'],
		['name' => 'store#liste', 'url' => '/store', 'verb' => 'GET'],
		['name' => 'store#installieren', 'url' => '/store/installieren', 'verb' => 'POST'],
		['name' => 'store#icon', 'url' => '/store/icon/{app}', 'verb' => 'GET', 'requirements' => ['app' => '[a-z0-9_-]+']],
		['name' => 'store#alle', 'url' => '/store/alle', 'verb' => 'GET'],
		['name' => 'store#freigeben', 'url' => '/store/freigabe', 'verb' => 'POST'],
	],
];
