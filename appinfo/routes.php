<?php

declare(strict_types=1);

// Startseite: Einrichtung je Konto speichern (layout) und neue Apps laden (store); Verwaltungsseite: Freigaben pflegen; KI-Chat und Agenten
return [
	'routes' => [
		['name' => 'layout#speichern', 'url' => '/layout', 'verb' => 'POST'],
		['name' => 'store#liste', 'url' => '/store', 'verb' => 'GET'],
		['name' => 'store#installieren', 'url' => '/store/installieren', 'verb' => 'POST'],
		['name' => 'store#icon', 'url' => '/store/icon/{app}', 'verb' => 'GET', 'requirements' => ['app' => '[a-z0-9_-]+']],
		['name' => 'kopplung#code', 'url' => '/chat/koppelcode', 'verb' => 'POST'],
		['name' => 'kopplung#stand', 'url' => '/chat/koppelstand', 'verb' => 'GET'],
		['name' => 'kopplung#skript', 'url' => '/chat/koppeln/{code}', 'verb' => 'GET', 'requirements' => ['code' => '[A-Za-z0-9]+']],
		['name' => 'kopplung#koppeln', 'url' => '/chat/koppeln/{code}', 'verb' => 'POST', 'requirements' => ['code' => '[A-Za-z0-9]+']],
		['name' => 'chat#einstellungen', 'url' => '/chat/einstellungen', 'verb' => 'GET'],
		['name' => 'chat#einstellungenSpeichern', 'url' => '/chat/einstellungen', 'verb' => 'POST'],
		['name' => 'chat#pruefen', 'url' => '/chat/pruefen', 'verb' => 'POST'],
		['name' => 'chat#kontextInfo', 'url' => '/chat/kontext', 'verb' => 'GET'],
		['name' => 'chat#liste', 'url' => '/chat', 'verb' => 'GET'],
		['name' => 'chat#neu', 'url' => '/chat', 'verb' => 'POST'],
		['name' => 'chat#zeigen', 'url' => '/chat/{id}', 'verb' => 'GET', 'requirements' => ['id' => '\\d+']],
		['name' => 'chat#senden', 'url' => '/chat/{id}/senden', 'verb' => 'POST', 'requirements' => ['id' => '\\d+']],
		['name' => 'chat#archivieren', 'url' => '/chat/{id}/archiv', 'verb' => 'POST', 'requirements' => ['id' => '\\d+']],
		['name' => 'chat#loeschen', 'url' => '/chat/{id}', 'verb' => 'DELETE', 'requirements' => ['id' => '\\d+']],
		['name' => 'chat#agentWaehlen', 'url' => '/chat/{id}/agent', 'verb' => 'POST', 'requirements' => ['id' => '\\d+']],
		// Agenten (0.9.0): Liste für das Chat-Fenster, eigene anlegen/ändern/löschen; Verwaltung nur für Administratoren
		['name' => 'agenten#liste', 'url' => '/agenten', 'verb' => 'GET'],
		['name' => 'agenten#anlegen', 'url' => '/agenten', 'verb' => 'POST'],
		['name' => 'agenten#verwaltung', 'url' => '/agenten/verwaltung', 'verb' => 'GET'],
		['name' => 'agenten#verwaltungSpeichern', 'url' => '/agenten/verwaltung', 'verb' => 'POST'],
		['name' => 'agenten#pruefen', 'url' => '/agenten/pruefen', 'verb' => 'POST'],
		['name' => 'agenten#aendern', 'url' => '/agenten/{id}', 'verb' => 'PUT', 'requirements' => ['id' => '\\d+']],
		['name' => 'agenten#loeschen', 'url' => '/agenten/{id}', 'verb' => 'DELETE', 'requirements' => ['id' => '\\d+']],
		['name' => 'store#alle', 'url' => '/store/alle', 'verb' => 'GET'],
		['name' => 'store#freigeben', 'url' => '/store/freigabe', 'verb' => 'POST'],
	],
];
