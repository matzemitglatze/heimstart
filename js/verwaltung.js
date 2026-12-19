/*
 * Verwaltungsseite „Heimstart“ (Einstellungen → Verwaltung → Heimstart, nur für Administratoren): Hier legt der
 * Administrator fest, welche Apps aus dem Nextcloud-App-Store die Konten selbst auf der Startseite laden dürfen
 * („+“ → „Neue Apps“, apps.js). Eine freigegebene App wird beim Laden für die ganze Instanz eingeschaltet, genau wie
 * unter „Apps“. Gespeichert wird die Liste als App-Einstellung heimstart/freigegebene_apps (StoreController.php, Freigabe.php).
 * Texte de, en, es, fr nach der Sprache des Kontos.
 */
(function () {
	'use strict';

	var TEXTE = {
		de: { titel: 'Neue Apps freigeben', einleitung: 'Konten sehen und laden auf ihrer Startseite („+“ → „Neue Apps“) ausschließlich die Apps, die hier einen Haken haben. Den App-Store von Nextcloud sehen sie nicht. Eine geladene App wird für die ganze Instanz eingeschaltet, genau wie unter „Apps“. Apps, die schon installiert sind, stehen allen Konten zur Verfügung und brauchen keinen Haken.',
			frei_titel: 'Freigegeben', frei_leer: 'Noch nichts freigegeben: Konten sehen unter „Neue Apps“ nichts.', such_titel: 'Weitere Apps suchen und freigeben', bereits: 'Bereits installiert, für alle Konten da', wartet: 'noch nicht installiert',
			suche: 'Apps suchen …', suche_label: 'Apps im App-Store suchen', freigegeben: 'Freigegeben', installiert: 'installiert', lade: 'Der App-Store wird gelesen …',
			store_fehler: 'Der App-Store ließ sich nicht lesen. Hat der Server Zugang zum Internet?', store_aus: 'Der App-Store ist auf diesem Server abgeschaltet oder der Ordner für Apps ist nicht beschreibbar: Nutzer können keine Apps laden.',
			chat_titel: 'KI-Chat in der Kopfleiste', chat_einleitung: 'Das Symbol in der Kopfleiste (statt der Glocke) öffnet ein Fenster mit dem Assistenten. Es erscheint, sobald hier Adresse und Token stehen oder unten ein Sprachmodell für Agenten eingetragen ist. Jedes Gespräch ist eine eigene Sitzung beim Assistenten; ältere Gespräche löscht der Server selbst.', chat_url: 'Adresse des Assistenten', chat_token: 'Zugangs-Token (Gateway)', chat_token_gesetzt: 'gesetzt, leer lassen zum Behalten', chat_tage_aktiv: 'Gespräche löschen nach … Tagen ohne neue Nachricht', chat_tage_archiv: 'Archivierte Gespräche löschen nach … Tagen', chat_null: '0 = nie', chat_speichern: 'Speichern', chat_pruefen: 'Verbindung prüfen', ergebnis_ok: 'Verbindung steht.', ergebnis_token: 'Der Assistent lehnt das Token ab.', ergebnis_schnittstelle_aus: 'Erreichbar, aber die Schnittstelle /v1 ist beim Assistenten nicht eingeschaltet (gateway.http.endpoints.chatCompletions).', ergebnis_nicht_erreichbar: 'Nicht erreichbar. Stimmen Adresse und Netz?', ergebnis_fehler: 'Unerwartete Antwort des Assistenten.', adresse_falsch: 'Die Adresse muss mit http:// oder https:// beginnen.', chat_status_ok: 'Verbunden mit {url}', chat_status_nein: 'Noch nicht verbunden. Ohne Assistent und ohne Sprachmodell für Agenten erscheint der Chat nicht, die Glocke bleibt.', chat_verbinden: 'Assistenten verbinden', chat_verbinden_text: 'Diesen Befehl auf dem Rechner einfügen, auf dem der Assistent (OpenClaw) läuft, als root (zum Beispiel per SSH). Er schaltet die Schnittstelle ein, falls nötig (das Gateway startet dann kurz neu), und schickt Adresse und Token einmalig hierher. Das Token wird nirgends angezeigt. Gültig für 15 Minuten, einmal verwendbar.', chat_kopieren: 'Befehl kopieren', chat_kopiert: 'Kopiert', chat_wartet: 'Warte auf den Assistenten …', chat_verbunden: 'Verbunden.', chat_abgelaufen: 'Der Code ist abgelaufen. Bitte neu erzeugen.', chat_manuell: 'Adresse und Token von Hand eintragen', chat_aufbewahrung: 'Aufbewahrung', gespeichert: 'Gespeichert.', speichern_fehler: 'Das Speichern ist fehlgeschlagen.', keine: 'Keine Treffer.', mehr: '{n} weitere Treffer – bitte die Suche eingrenzen.', anzahl: '{n} freigegeben' },
		en: { titel: 'Approve new apps', einleitung: 'Accounts see and load only the apps ticked here, on their start page (“+” → “New apps”). They do not see the Nextcloud app store. A loaded app is turned on for the whole instance, just like under “Apps”. Apps that are already installed are available to all accounts and need no tick.',
			frei_titel: 'Approved', frei_leer: 'Nothing approved yet: accounts see nothing under “New apps”.', such_titel: 'Search and approve more apps', bereits: 'Already installed, available to all accounts', wartet: 'not installed yet',
			suche: 'Search apps …', suche_label: 'Search the app store', freigegeben: 'Approved', installiert: 'installed', lade: 'Reading the app store …',
			store_fehler: 'The app store could not be read. Does the server have internet access?', store_aus: 'The app store is turned off on this server or the apps folder is not writable: users cannot load apps.',
			chat_titel: 'AI chat in the header', chat_einleitung: 'The icon in the header (instead of the bell) opens a panel with the assistant. It appears once address and token are set here or a language model for agents is entered below. Each conversation is its own session with the assistant; the server deletes older conversations by itself.', chat_url: 'Address of the assistant', chat_token: 'Access token (gateway)', chat_token_gesetzt: 'set, leave empty to keep it', chat_tage_aktiv: 'Delete conversations after … days without a new message', chat_tage_archiv: 'Delete archived conversations after … days', chat_null: '0 = never', chat_speichern: 'Save', chat_pruefen: 'Test connection', ergebnis_ok: 'Connection works.', ergebnis_token: 'The assistant rejects the token.', ergebnis_schnittstelle_aus: 'Reachable, but the /v1 interface is not turned on at the assistant (gateway.http.endpoints.chatCompletions).', ergebnis_nicht_erreichbar: 'Not reachable. Are address and network correct?', ergebnis_fehler: 'Unexpected reply from the assistant.', adresse_falsch: 'The address must start with http:// or https://.', chat_status_ok: 'Connected to {url}', chat_status_nein: 'Not connected yet. Without the assistant and without a language model for agents the chat does not appear and the bell stays.', chat_verbinden: 'Connect assistant', chat_verbinden_text: 'Paste this command as root on the machine where the assistant (OpenClaw) runs (for example over SSH). It turns the interface on if needed (the gateway then restarts briefly) and sends address and token here once. The token is never shown. Valid for 15 minutes, usable once.', chat_kopieren: 'Copy command', chat_kopiert: 'Copied', chat_wartet: 'Waiting for the assistant …', chat_verbunden: 'Connected.', chat_abgelaufen: 'The code has expired. Please create a new one.', chat_manuell: 'Enter address and token by hand', chat_aufbewahrung: 'Retention', gespeichert: 'Saved.', speichern_fehler: 'Saving failed.', keine: 'No matches.', mehr: '{n} more matches – please narrow the search.', anzahl: '{n} approved' },
		es: { titel: 'Autorizar nuevas aplicaciones', einleitung: 'Las cuentas ven y cargan en su página de inicio («+» → «Nuevas apps») solo las aplicaciones marcadas aquí. No ven la tienda de Nextcloud. Una aplicación cargada se activa para toda la instancia, igual que en «Aplicaciones». Las aplicaciones ya instaladas están disponibles para todas las cuentas y no necesitan marca.',
			frei_titel: 'Autorizadas', frei_leer: 'Aún no hay nada autorizado: las cuentas no ven nada en «Nuevas apps».', such_titel: 'Buscar y autorizar más aplicaciones', bereits: 'Ya instalada, disponible para todas las cuentas', wartet: 'aún sin instalar',
			suche: 'Buscar aplicaciones …', suche_label: 'Buscar en la tienda de aplicaciones', freigegeben: 'Autorizada', installiert: 'instalada', lade: 'Leyendo la tienda de aplicaciones …',
			store_fehler: 'No se pudo leer la tienda de aplicaciones. ¿Tiene el servidor acceso a internet?', store_aus: 'La tienda de aplicaciones está desactivada en este servidor o la carpeta de aplicaciones no se puede escribir: los usuarios no pueden cargar aplicaciones.',
			chat_titel: 'Chat de IA en la barra superior', chat_einleitung: 'El icono de la barra superior (en lugar de la campana) abre un panel con el asistente. Aparece en cuanto aquí hay dirección y token o más abajo un modelo de lenguaje para agentes. Cada conversación es una sesión propia con el asistente; el servidor elimina las antiguas por sí mismo.', chat_url: 'Dirección del asistente', chat_token: 'Token de acceso (gateway)', chat_token_gesetzt: 'establecido, déjalo vacío para conservarlo', chat_tage_aktiv: 'Eliminar conversaciones tras … días sin mensajes nuevos', chat_tage_archiv: 'Eliminar conversaciones archivadas tras … días', chat_null: '0 = nunca', chat_speichern: 'Guardar', chat_pruefen: 'Probar conexión', ergebnis_ok: 'La conexión funciona.', ergebnis_token: 'El asistente rechaza el token.', ergebnis_schnittstelle_aus: 'Accesible, pero la interfaz /v1 no está activada en el asistente (gateway.http.endpoints.chatCompletions).', ergebnis_nicht_erreichbar: 'No accesible. ¿Son correctas la dirección y la red?', ergebnis_fehler: 'Respuesta inesperada del asistente.', adresse_falsch: 'La dirección debe empezar por http:// o https://.', chat_status_ok: 'Conectado con {url}', chat_status_nein: 'Aún no conectado. Sin asistente y sin modelo de lenguaje para agentes el chat no aparece y la campana se queda.', chat_verbinden: 'Conectar asistente', chat_verbinden_text: 'Pega este comando como root en el equipo donde se ejecuta el asistente (OpenClaw), por ejemplo por SSH. Activa la interfaz si hace falta (el gateway se reinicia un momento) y envía aquí una sola vez la dirección y el token. El token no se muestra nunca. Válido 15 minutos, de un solo uso.', chat_kopieren: 'Copiar comando', chat_kopiert: 'Copiado', chat_wartet: 'Esperando al asistente …', chat_verbunden: 'Conectado.', chat_abgelaufen: 'El código ha caducado. Crea uno nuevo.', chat_manuell: 'Introducir dirección y token a mano', chat_aufbewahrung: 'Conservación', gespeichert: 'Guardado.', speichern_fehler: 'No se pudo guardar.', keine: 'Sin resultados.', mehr: '{n} resultados más: acota la búsqueda.', anzahl: '{n} autorizadas' },
		fr: { titel: 'Autoriser de nouvelles applications', einleitung: "Les comptes voient et chargent sur leur page d'accueil (« + » → « Nouvelles apps ») uniquement les applications cochées ici. Ils ne voient pas la boutique Nextcloud. Une application chargée est activée pour toute l'instance, comme sous « Applications ». Les applications déjà installées sont disponibles pour tous les comptes et n'ont pas besoin d'être cochées.",
			frei_titel: 'Autorisées', frei_leer: "Rien d'autorisé pour l'instant : les comptes ne voient rien sous « Nouvelles apps ».", such_titel: "Rechercher et autoriser d'autres applications", bereits: 'Déjà installée, disponible pour tous les comptes', wartet: 'pas encore installée',
			suche: 'Rechercher des applications …', suche_label: 'Rechercher dans la boutique', freigegeben: 'Autorisée', installiert: 'installée', lade: 'Lecture de la boutique …',
			store_fehler: "La boutique n'a pas pu être lue. Le serveur a-t-il accès à internet ?", store_aus: "La boutique d'applications est désactivée sur ce serveur ou le dossier des applications n'est pas accessible en écriture : les utilisateurs ne peuvent pas charger d'applications.",
			chat_titel: 'Chat IA dans la barre du haut', chat_einleitung: "L'icône de la barre du haut (à la place de la cloche) ouvre un panneau avec l'assistant. Elle apparaît dès que l'adresse et le jeton sont renseignés ici ou qu'un modèle de langage pour les agents est indiqué plus bas. Chaque conversation est une session distincte chez l'assistant ; le serveur supprime lui-même les plus anciennes.", chat_url: "Adresse de l'assistant", chat_token: "Jeton d'accès (passerelle)", chat_token_gesetzt: 'défini, laisser vide pour le conserver', chat_tage_aktiv: 'Supprimer les conversations après … jours sans nouveau message', chat_tage_archiv: 'Supprimer les conversations archivées après … jours', chat_null: '0 = jamais', chat_speichern: 'Enregistrer', chat_pruefen: 'Tester la connexion', ergebnis_ok: 'La connexion fonctionne.', ergebnis_token: "L'assistant refuse le jeton.", ergebnis_schnittstelle_aus: "Joignable, mais l'interface /v1 n'est pas activée chez l'assistant (gateway.http.endpoints.chatCompletions).", ergebnis_nicht_erreichbar: "Injoignable. L'adresse et le réseau sont-ils corrects ?", ergebnis_fehler: "Réponse inattendue de l'assistant.", adresse_falsch: "L'adresse doit commencer par http:// ou https://.", chat_status_ok: 'Connecté à {url}', chat_status_nein: "Pas encore connecté. Sans assistant et sans modèle de langage pour les agents, le chat n'apparaît pas et la cloche reste.", chat_verbinden: "Connecter l'assistant", chat_verbinden_text: "Colle cette commande en root sur la machine où tourne l'assistant (OpenClaw), par exemple en SSH. Elle active l'interface si nécessaire (la passerelle redémarre brièvement) et envoie ici une seule fois l'adresse et le jeton. Le jeton n'est jamais affiché. Valable 15 minutes, utilisable une fois.", chat_kopieren: 'Copier la commande', chat_kopiert: 'Copié', chat_wartet: "En attente de l'assistant …", chat_verbunden: 'Connecté.', chat_abgelaufen: 'Le code a expiré. Crée-en un nouveau.', chat_manuell: "Saisir l'adresse et le jeton à la main", chat_aufbewahrung: 'Conservation', gespeichert: 'Enregistré.', speichern_fehler: "L'enregistrement a échoué.", keine: 'Aucun résultat.', mehr: '{n} autres résultats : précisez la recherche.', anzahl: '{n} autorisées' }
	};
	var TEXTE_AGENTEN = {
		de: { ag_titel: 'Agenten im KI-Chat', ag_einleitung: 'Neben dem Assistenten bietet der Chat weitere Agenten an: vorgefertigte von hier und, wenn erlaubt, eigene der Konten. Diese Agenten laufen in Nextcloud und arbeiten immer mit den Rechten der Person, die gerade mit ihnen spricht, nie mit mehr. Sie brauchen ein Sprachmodell mit OpenAI-kompatibler Schnittstelle (zum Beispiel LiteLLM), das Werkzeuge aufrufen kann.',
			ag_url: 'Adresse des Sprachmodells (OpenAI-kompatibel)', ag_key: 'Schlüssel', ag_modell: 'Modell', ag_denken: 'Denkstufe', ag_denken_aus: 'Vorgabe des Modells', ag_low: 'niedrig (schnell)', ag_medium: 'mittel', ag_high: 'hoch', ag_xhigh: 'sehr hoch (langsam)',
			ag_status_ok: 'Verbunden: Modell {m}', ag_status_nein: 'Noch kein Sprachmodell eingetragen: Außer dem Assistenten erscheinen keine Agenten.', ag_pruefen: 'Verbindung prüfen',
			ag_ergebnis_ok: 'Verbindung steht.', ag_ergebnis_modell: 'Verbindung steht, aber das Modell „{m}“ bietet der Server nicht an.', ag_ergebnis_token: 'Das Sprachmodell lehnt den Schlüssel ab.', ag_ergebnis_nicht_erreichbar: 'Nicht erreichbar. Stimmen Adresse und Netz?', ag_ergebnis_fehler: 'Unerwartete Antwort des Sprachmodells.',
			ag_vorgefertigt: 'Vorgefertigte Agenten', ag_vorgefertigt_hinweis: 'Jedes Konto sieht die Agenten, die für alle oder für eine seiner Gruppen freigegeben sind. Vorlagen für den Anfang legt der Befehl „occ heimstart:agenten-vorlagen“ an.',
			ag_neu: 'Neuer Agent', ag_bearbeiten: 'Bearbeiten', ag_leer: 'Noch keine vorgefertigten Agenten.', ag_fuer_alle: 'für alle Konten', ag_fuer_gruppen: 'für {g}', ag_fuer_niemand: 'für niemanden freigegeben', ag_openclaw: 'OpenClaw',
			ag_eigene: 'Eigene Agenten der Konten', ag_eigene_an: 'Konten dürfen eigene Agenten anlegen', ag_teilen_an: 'Konten dürfen eigene Agenten mit ihren Gruppen teilen (geteilte Agenten können nur lesen)',
			ag_werkzeuge_eigene: 'Was eigene Agenten höchstens dürfen:', ag_ordner: 'Von Agenten' },
		en: { ag_titel: 'Agents in the AI chat', ag_einleitung: 'Besides the assistant, the chat offers more agents: ready-made ones from here and, if allowed, the accounts’ own. These agents run in Nextcloud and always work with the permissions of the person talking to them, never more. They need a language model with an OpenAI-compatible interface (for example LiteLLM) that can call tools.',
			ag_url: 'Address of the language model (OpenAI-compatible)', ag_key: 'Key', ag_modell: 'Model', ag_denken: 'Reasoning', ag_denken_aus: 'Model default', ag_low: 'low (fast)', ag_medium: 'medium', ag_high: 'high', ag_xhigh: 'very high (slow)',
			ag_status_ok: 'Connected: model {m}', ag_status_nein: 'No language model entered yet: apart from the assistant, no agents appear.', ag_pruefen: 'Test connection',
			ag_ergebnis_ok: 'Connection works.', ag_ergebnis_modell: 'Connection works, but the server does not offer the model “{m}”.', ag_ergebnis_token: 'The language model rejects the key.', ag_ergebnis_nicht_erreichbar: 'Not reachable. Are address and network correct?', ag_ergebnis_fehler: 'Unexpected reply from the language model.',
			ag_vorgefertigt: 'Ready-made agents', ag_vorgefertigt_hinweis: 'Each account sees the agents shared with everyone or with one of its groups. The command “occ heimstart:agenten-vorlagen” creates starter templates.',
			ag_neu: 'New agent', ag_bearbeiten: 'Edit', ag_leer: 'No ready-made agents yet.', ag_fuer_alle: 'for all accounts', ag_fuer_gruppen: 'for {g}', ag_fuer_niemand: 'not shared with anyone', ag_openclaw: 'OpenClaw',
			ag_eigene: 'Accounts’ own agents', ag_eigene_an: 'Accounts may create their own agents', ag_teilen_an: 'Accounts may share their own agents with their groups (shared agents can only read)',
			ag_werkzeuge_eigene: 'What own agents may do at most:', ag_ordner: 'From agents' },
		es: { ag_titel: 'Agentes en el chat de IA', ag_einleitung: 'Además del asistente, el chat ofrece más agentes: los predefinidos de aquí y, si se permite, los propios de las cuentas. Estos agentes funcionan en Nextcloud y trabajan siempre con los permisos de la persona que habla con ellos, nunca con más. Necesitan un modelo de lenguaje con interfaz compatible con OpenAI (por ejemplo LiteLLM) que pueda usar herramientas.',
			ag_url: 'Dirección del modelo de lenguaje (compatible con OpenAI)', ag_key: 'Clave', ag_modell: 'Modelo', ag_denken: 'Razonamiento', ag_denken_aus: 'Valor del modelo', ag_low: 'bajo (rápido)', ag_medium: 'medio', ag_high: 'alto', ag_xhigh: 'muy alto (lento)',
			ag_status_ok: 'Conectado: modelo {m}', ag_status_nein: 'Aún no hay modelo de lenguaje: aparte del asistente no aparece ningún agente.', ag_pruefen: 'Probar conexión',
			ag_ergebnis_ok: 'La conexión funciona.', ag_ergebnis_modell: 'La conexión funciona, pero el servidor no ofrece el modelo «{m}».', ag_ergebnis_token: 'El modelo de lenguaje rechaza la clave.', ag_ergebnis_nicht_erreichbar: 'No accesible. ¿Son correctas la dirección y la red?', ag_ergebnis_fehler: 'Respuesta inesperada del modelo de lenguaje.',
			ag_vorgefertigt: 'Agentes predefinidos', ag_vorgefertigt_hinweis: 'Cada cuenta ve los agentes compartidos con todos o con uno de sus grupos. El comando «occ heimstart:agenten-vorlagen» crea plantillas para empezar.',
			ag_neu: 'Nuevo agente', ag_bearbeiten: 'Editar', ag_leer: 'Aún no hay agentes predefinidos.', ag_fuer_alle: 'para todas las cuentas', ag_fuer_gruppen: 'para {g}', ag_fuer_niemand: 'no compartido con nadie', ag_openclaw: 'OpenClaw',
			ag_eigene: 'Agentes propios de las cuentas', ag_eigene_an: 'Las cuentas pueden crear sus propios agentes', ag_teilen_an: 'Las cuentas pueden compartir sus agentes con sus grupos (los agentes compartidos solo pueden leer)',
			ag_werkzeuge_eigene: 'Lo que pueden hacer como máximo los agentes propios:', ag_ordner: 'De agentes' },
		fr: { ag_titel: 'Agents dans le chat IA', ag_einleitung: "En plus de l'assistant, le chat propose d'autres agents : des agents prêts à l'emploi définis ici et, si c'est permis, ceux des comptes. Ces agents tournent dans Nextcloud et travaillent toujours avec les droits de la personne qui leur parle, jamais plus. Ils ont besoin d'un modèle de langage avec une interface compatible OpenAI (par exemple LiteLLM) capable d'appeler des outils.",
			ag_url: 'Adresse du modèle de langage (compatible OpenAI)', ag_key: 'Clé', ag_modell: 'Modèle', ag_denken: 'Raisonnement', ag_denken_aus: 'Valeur du modèle', ag_low: 'faible (rapide)', ag_medium: 'moyen', ag_high: 'élevé', ag_xhigh: 'très élevé (lent)',
			ag_status_ok: 'Connecté : modèle {m}', ag_status_nein: "Pas encore de modèle de langage : à part l'assistant, aucun agent n'apparaît.", ag_pruefen: 'Tester la connexion',
			ag_ergebnis_ok: 'La connexion fonctionne.', ag_ergebnis_modell: "La connexion fonctionne, mais le serveur ne propose pas le modèle « {m} ».", ag_ergebnis_token: 'Le modèle de langage refuse la clé.', ag_ergebnis_nicht_erreichbar: "Injoignable. L'adresse et le réseau sont-ils corrects ?", ag_ergebnis_fehler: 'Réponse inattendue du modèle de langage.',
			ag_vorgefertigt: "Agents prêts à l'emploi", ag_vorgefertigt_hinweis: "Chaque compte voit les agents partagés avec tous ou avec l'un de ses groupes. La commande « occ heimstart:agenten-vorlagen » crée des modèles pour commencer.",
			ag_neu: 'Nouvel agent', ag_bearbeiten: 'Modifier', ag_leer: "Pas encore d'agent prêt à l'emploi.", ag_fuer_alle: 'pour tous les comptes', ag_fuer_gruppen: 'pour {g}', ag_fuer_niemand: 'partagé avec personne', ag_openclaw: 'OpenClaw',
			ag_eigene: 'Agents propres des comptes', ag_eigene_an: 'Les comptes peuvent créer leurs propres agents', ag_teilen_an: 'Les comptes peuvent partager leurs agents avec leurs groupes (les agents partagés peuvent seulement lire)',
			ag_werkzeuge_eigene: 'Ce que les agents propres peuvent faire au maximum :', ag_ordner: 'Des agents' }
	};
	Object.keys(TEXTE_AGENTEN).forEach(function (l) { Object.keys(TEXTE_AGENTEN[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_AGENTEN[l][k]; }); });
	// Neu in 0.10.0: Internet für Agenten (Suchmaschine, höchste Stufe für eigene Agenten)
	var TEXTE_INTERNET = {
		de: { ag_internet: 'Internet für Agenten', ag_internet_hinweis: 'Agenten lesen im Internet nur: suchen und öffentliche Seiten lesen, keine Formulare, keine Anmeldung. Adressen im eigenen Netz sind gesperrt. Für die Suche braucht es eine SearXNG-Instanz mit JSON-Ausgabe; ohne sie lesen Agenten nur Seiten, deren Adresse sie bekommen. Vorgefertigte Agenten stellst du einzeln ein.',
			ag_suche_url: 'Adresse der Suchmaschine (SearXNG)', ag_internet_eigene: 'Internet für eigene Agenten höchstens:',
			ag_streng: 'Strenger Schutz', ag_streng_alle: 'Bei Agenten mit dem ganzen Internet (empfohlen)', ag_streng_immer: 'Bei allen Agenten mit Internet', ag_streng_aus: 'Aus',
			ag_streng_hinweis: 'Sobald in einem Gespräch Daten aus der Cloud gelesen wurden (Dateien, Termine, Kontakte, Wissen, eine geöffnete Datei, Antworten des Assistenten), öffnen Agenten dort keine Webseiten mehr. So kann eine präparierte Seite keine Daten hinaustragen. Für eine Recherche danach beginnt man ein neues Gespräch.' },
		en: { ag_internet: 'Internet for agents', ag_internet_hinweis: 'Agents only read on the internet: search and read public pages, no forms, no logins. Addresses in the local network are blocked. Search needs a SearXNG instance with JSON output; without it, agents only read pages whose address they get. Set ready-made agents one by one.',
			ag_suche_url: 'Address of the search engine (SearXNG)', ag_internet_eigene: 'Internet for own agents at most:',
			ag_streng: 'Strict protection', ag_streng_alle: 'For agents with the whole internet (recommended)', ag_streng_immer: 'For all agents with internet', ag_streng_aus: 'Off',
			ag_streng_hinweis: 'Once data from the cloud has been read in a conversation (files, calendar, contacts, knowledge, an open file, answers of the assistant), agents open no more web pages there. That way a manipulated page cannot carry data out. For web research after that, start a new conversation.' },
		es: { ag_internet: 'Internet para agentes', ag_internet_hinweis: 'Los agentes solo leen en internet: buscan y leen páginas públicas, sin formularios ni inicios de sesión. Las direcciones de la red local están bloqueadas. La búsqueda necesita una instancia de SearXNG con salida JSON; sin ella, los agentes solo leen páginas cuya dirección reciben. Los agentes predefinidos se configuran uno a uno.',
			ag_suche_url: 'Dirección del buscador (SearXNG)', ag_internet_eigene: 'Internet para agentes propios como máximo:',
			ag_streng: 'Protección estricta', ag_streng_alle: 'Para agentes con todo internet (recomendado)', ag_streng_immer: 'Para todos los agentes con internet', ag_streng_aus: 'Desactivada',
			ag_streng_hinweis: 'En cuanto en una conversación se han leído datos de la nube (archivos, calendario, contactos, conocimiento, un archivo abierto, respuestas del asistente), los agentes ya no abren páginas web en ella. Así una página manipulada no puede sacar datos. Para buscar en la web después, se empieza una conversación nueva.' },
		fr: { ag_internet: 'Internet pour les agents', ag_internet_hinweis: "Les agents ne font que lire sur internet : chercher et lire des pages publiques, pas de formulaires, pas de connexion. Les adresses du réseau local sont bloquées. La recherche demande une instance SearXNG avec sortie JSON ; sans elle, les agents lisent seulement les pages dont ils reçoivent l'adresse. Les agents prêts à l'emploi se règlent un par un.",
			ag_suche_url: 'Adresse du moteur de recherche (SearXNG)', ag_internet_eigene: 'Internet pour les agents propres au maximum :',
			ag_streng: 'Protection stricte', ag_streng_alle: 'Pour les agents avec tout internet (recommandé)', ag_streng_immer: 'Pour tous les agents avec internet', ag_streng_aus: 'Désactivée',
			ag_streng_hinweis: "Dès que des données du cloud ont été lues dans une conversation (fichiers, agenda, contacts, connaissances, un fichier ouvert, réponses de l'assistant), les agents n'y ouvrent plus de pages web. Ainsi une page piégée ne peut pas faire sortir de données. Pour une recherche web ensuite, on commence une nouvelle conversation." }
	};
	Object.keys(TEXTE_INTERNET).forEach(function (l) { Object.keys(TEXTE_INTERNET[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_INTERNET[l][k]; }); });
	// Neu in 0.11.0: wiederkehrende Aufgaben (wie viele je Konto, 0 = aus)
	var TEXTE_AUFGABEN = {
		de: { ag_aufgaben: 'Wiederkehrende Aufgaben', ag_aufgaben_max: 'Aufgaben je Konto', ag_aufgaben_aus: 'Aus',
			ag_aufgaben_hinweis: 'Agenten erledigen eine Aufgabe zur eingestellten Zeit, höchstens einmal am Tag (zum Beispiel jeden Morgen einen Bericht). Sie arbeiten dann mit den Rechten der Person, die die Aufgabe angelegt hat, nur mit den festen Rechten des Agenten. Jeder Lauf belegt das Sprachmodell wie eine Antwort im Chat.' },
		en: { ag_aufgaben: 'Recurring tasks', ag_aufgaben_max: 'Tasks per account', ag_aufgaben_aus: 'Off',
			ag_aufgaben_hinweis: 'Agents do a task at the set time, at most once a day (for example a report every morning). They then work with the permissions of the person who created the task, and only with the agent\'s fixed permissions. Each run uses the language model like a reply in the chat.' },
		es: { ag_aufgaben: 'Tareas periódicas', ag_aufgaben_max: 'Tareas por cuenta', ag_aufgaben_aus: 'Desactivadas',
			ag_aufgaben_hinweis: 'Los agentes hacen una tarea a la hora fijada, como mucho una vez al día (por ejemplo, un informe cada mañana). Trabajan entonces con los permisos de la persona que creó la tarea y solo con los permisos fijos del agente. Cada ejecución usa el modelo de lenguaje como una respuesta en el chat.' },
		fr: { ag_aufgaben: 'Tâches récurrentes', ag_aufgaben_max: 'Tâches par compte', ag_aufgaben_aus: 'Désactivées',
			ag_aufgaben_hinweis: "Les agents font une tâche à l'heure choisie, au plus une fois par jour (par exemple un rapport chaque matin). Ils travaillent alors avec les droits de la personne qui a créé la tâche, et seulement avec les droits fixes de l'agent. Chaque exécution utilise le modèle de langage comme une réponse dans le chat." }
	};
	Object.keys(TEXTE_AUFGABEN).forEach(function (l) { Object.keys(TEXTE_AUFGABEN[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_AUFGABEN[l][k]; }); });
	// Neu in 0.13.0: Name und Logo der Firma
	var TEXTE_MARKE = {
		de: { mk_titel: 'Name und Logo der Firma', mk_einleitung: 'Stehen oben links in der Kopfleiste, auf der Anmeldeseite und im Titel des Browser-Tabs. Gelten für alle Konten.',
			mk_name: 'Firmenname', mk_name_speichern: 'Namen speichern', mk_name_leer: 'Bitte einen Namen eingeben.', mk_logo: 'Logo', mk_logo_waehlen: 'Logo hochladen …',
			mk_logo_hinweis: 'SVG oder PNG, am besten mit durchsichtigem Hintergrund. Quer- und Hochformat gehen; ein dunkles, einfarbiges Logo wird im dunklen Modus von selbst hell.',
			mk_logo_fehler: 'Das Logo ließ sich nicht speichern: {m}', mk_name_zeigen: 'Namen neben dem Logo zeigen', mk_name_zeigen_info: 'Ausschalten, wenn das Logo den Namen schon enthält.',
			mk_vorschau: 'Vorschau', mk_design: 'Weitere Einstellungen zum Aussehen (Farben, Symbol im Browser-Tab)' },
		en: { mk_titel: 'Company name and logo', mk_einleitung: 'Shown at the top left of the header, on the login page and in the title of the browser tab. They apply to all accounts.',
			mk_name: 'Company name', mk_name_speichern: 'Save name', mk_name_leer: 'Please enter a name.', mk_logo: 'Logo', mk_logo_waehlen: 'Upload logo …',
			mk_logo_hinweis: 'SVG or PNG, ideally with a transparent background. Landscape and portrait both work; a dark single-colour logo turns light by itself in dark mode.',
			mk_logo_fehler: 'The logo could not be saved: {m}', mk_name_zeigen: 'Show the name next to the logo', mk_name_zeigen_info: 'Turn this off if the logo already contains the name.',
			mk_vorschau: 'Preview', mk_design: 'More appearance settings (colours, icon in the browser tab)' },
		es: { mk_titel: 'Nombre y logotipo de la empresa', mk_einleitung: 'Aparecen arriba a la izquierda en la barra superior, en la página de inicio de sesión y en el título de la pestaña del navegador. Se aplican a todas las cuentas.',
			mk_name: 'Nombre de la empresa', mk_name_speichern: 'Guardar nombre', mk_name_leer: 'Introduce un nombre.', mk_logo: 'Logotipo', mk_logo_waehlen: 'Subir logotipo …',
			mk_logo_hinweis: 'SVG o PNG, mejor con fondo transparente. Sirve en horizontal y en vertical; un logotipo oscuro de un solo color se vuelve claro por sí solo en el modo oscuro.',
			mk_logo_fehler: 'No se pudo guardar el logotipo: {m}', mk_name_zeigen: 'Mostrar el nombre junto al logotipo', mk_name_zeigen_info: 'Desactívalo si el logotipo ya contiene el nombre.',
			mk_vorschau: 'Vista previa', mk_design: 'Más ajustes de apariencia (colores, icono de la pestaña del navegador)' },
		fr: { mk_titel: "Nom et logo de l'entreprise", mk_einleitung: "Affichés en haut à gauche de la barre, sur la page de connexion et dans le titre de l'onglet du navigateur. Valables pour tous les comptes.",
			mk_name: "Nom de l'entreprise", mk_name_speichern: 'Enregistrer le nom', mk_name_leer: 'Saisis un nom.', mk_logo: 'Logo', mk_logo_waehlen: 'Téléverser le logo …',
			mk_logo_hinweis: "SVG ou PNG, idéalement avec un fond transparent. Paysage ou portrait ; un logo sombre d'une seule couleur devient clair tout seul en mode sombre.",
			mk_logo_fehler: "Le logo n'a pas pu être enregistré : {m}", mk_name_zeigen: 'Afficher le nom à côté du logo', mk_name_zeigen_info: 'À désactiver si le logo contient déjà le nom.',
			mk_vorschau: 'Aperçu', mk_design: "Autres réglages de l'apparence (couleurs, icône de l'onglet du navigateur)" }
	};
	Object.keys(TEXTE_MARKE).forEach(function (l) { Object.keys(TEXTE_MARKE[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_MARKE[l][k]; }); });
	function t(k) {
		var tabelle = TEXTE[String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase()] || TEXTE.de;
		return tabelle[k] !== undefined ? tabelle[k] : TEXTE.de[k];
	}
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	var HOCH = 60;   // so viele Suchtreffer zeigt die Liste auf einmal (der Store hat rund tausend Apps)
	var wurzel, freiListe, liste, status, zaehler, suchfeld, apps = [], frei = {}, speicherUhr = null;

	function kopf() {
		var token = (window.OC && OC.requestToken) || document.head.getAttribute('data-requesttoken') || '';
		return { 'OCS-APIRequest': 'true', 'requesttoken': token, 'Accept': 'application/json', 'Content-Type': 'application/json' };
	}
	function adresse(pfad) { return ((window.OC && OC.webroot) || '') + pfad; }

	function meldung(text, fehler) {
		status.textContent = text;
		status.className = 'hs-verw-status' + (fehler ? ' hs-verw-fehler' : '');
	}

	function speichern() {
		clearTimeout(speicherUhr);
		speicherUhr = setTimeout(function () {
			var ids = Object.keys(frei).filter(function (k) { return frei[k]; });
			fetch(adresse('/apps/heimstart/store/freigabe'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ apps: ids.join(',') }) })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } meldung(t('gespeichert')); })
				.catch(function () { meldung(t('speichern_fehler'), true); });
		}, 250);
	}

	// Eine Zeile: mit Haken (freigeben oder zurücknehmen) oder, bei schon installierten Apps, ohne Haken mit Hinweis
	function zeile(a, mitHaken) {
		var z = el('li', 'hs-verw-zeile');
		var label = el(mitHaken ? 'label' : 'div', 'hs-verw-label');
		if (mitHaken) {
			var box = el('input');
			box.type = 'checkbox';
			box.checked = !!frei[a.id];
			box.addEventListener('change', function () { frei[a.id] = box.checked; zaehlen(); speichern(); zeichnen(); });
			label.appendChild(box);
		} else {
			label.appendChild(el('span', 'hs-verw-haken', '✓'));
		}
		var text = el('span', 'hs-verw-text');
		var name = el('span', 'hs-verw-name', a.name);
		if (a.installiert) { name.appendChild(el('span', 'hs-verw-marke', mitHaken ? t('installiert') : t('bereits'))); }
		else if (frei[a.id]) { name.appendChild(el('span', 'hs-verw-marke hs-verw-wartet', t('wartet'))); }
		text.appendChild(name);
		if (a.summary) { text.appendChild(el('span', 'hs-verw-info', a.summary)); }
		label.appendChild(text);
		z.appendChild(label);
		return z;
	}

	function zeichnen() {
		var q = suchfeld.value.trim().toLowerCase();
		// 1. Freigegebene stehen immer oben, auch ohne Suche
		freiListe.textContent = '';
		var freigegeben = apps.filter(function (a) { return frei[a.id]; });
		if (!freigegeben.length) { freiListe.appendChild(el('li', 'hs-verw-leer', t('frei_leer'))); }
		freigegeben.forEach(function (a) { freiListe.appendChild(zeile(a, true)); });
		// 2. Alle anderen: Suche, die besten Treffer zuerst (genau, Anfang, irgendwo), dann nach Name (die Liste kommt schon sortiert)
		function rang(a) {
			var n = a.name.toLowerCase();
			if (!q) { return 3; }
			if (a.id === q || n === q) { return 0; }
			if (n.indexOf(q) === 0 || a.id.indexOf(q) === 0) { return 1; }
			return n.indexOf(q) >= 0 || a.id.indexOf(q) >= 0 ? 2 : 3;
		}
		var treffer = apps.filter(function (a) {
			return !frei[a.id] && (!q || a.id.indexOf(q) >= 0 || a.name.toLowerCase().indexOf(q) >= 0 || (a.summary || '').toLowerCase().indexOf(q) >= 0);
		});
		treffer.sort(function (a, b) { return ((a.installiert ? 1 : 0) - (b.installiert ? 1 : 0)) || (rang(a) - rang(b)); });
		liste.textContent = '';
		if (!treffer.length) { liste.appendChild(el('li', 'hs-verw-leer', t('keine'))); }
		treffer.slice(0, HOCH).forEach(function (a) { liste.appendChild(zeile(a, !a.installiert)); });
		if (treffer.length > HOCH) { liste.appendChild(el('li', 'hs-verw-leer', t('mehr').replace('{n}', String(treffer.length - HOCH)))); }
	}
	function zaehlen() {
		var n = Object.keys(frei).filter(function (k) { return frei[k]; }).length;
		zaehler.textContent = t('anzahl').replace('{n}', String(n));
	}

	function laden() {
		fetch(adresse('/apps/heimstart/store/alle'), { credentials: 'same-origin', headers: kopf() })
			.then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
			.then(function (x) {
				(x.d.freigegeben || []).forEach(function (id) { frei[id] = true; });
				if (!x.ok) { throw new Error('store'); }
				apps = x.d.apps || [];
				// Freigegebene Kennungen, die der Store (für diese Version) nicht kennt, bleiben in der Liste sichtbar
				var bekannt = {};
				apps.forEach(function (a) { bekannt[a.id] = true; });
				Object.keys(frei).forEach(function (id) { if (!bekannt[id]) { apps.push({ id: id, name: id, summary: '', installiert: false }); } });
				if (x.d.storeErlaubt === false) { meldung(t('store_aus'), true); } else { meldung(''); }
				zaehlen();
				zeichnen();
			})
			.catch(function () { meldung(t('store_fehler'), true); zaehlen(); zeichnen(); });
	}

	// ---------- KI-Chat: Assistenten verbinden, Aufbewahrung ----------
	function chatBereich() {
		var box = el('div', 'hs-verw-chat');
		box.id = 'hs-verw-chat';
		box.appendChild(el('h2', 'hs-verw-abstand2', 'Heimstart – ' + t('chat_titel')));
		box.appendChild(el('p', 'settings-hint', t('chat_einleitung')));

		// Stand der Verbindung
		var stand = el('p', 'hs-verw-stand');
		stand.setAttribute('role', 'status');
		box.appendChild(stand);

		// Verbinden mit einem Befehl (Einmal-Code)
		var verbinden = el('div', 'hs-verw-knoepfe');
		var verbindenKnopf = el('button', 'primary', t('chat_verbinden'));
		verbindenKnopf.type = 'button';
		verbinden.appendChild(verbindenKnopf);
		box.appendChild(verbinden);
		var befehlBox = el('div', 'hs-verw-befehl');
		befehlBox.hidden = true;
		befehlBox.appendChild(el('p', 'settings-hint', t('chat_verbinden_text')));
		var pre = el('pre', 'hs-verw-pre');
		var kopierKnopf = el('button', '', t('chat_kopieren'));
		kopierKnopf.type = 'button';
		var warte = el('span', 'hs-verw-ausgabe');
		var befehlZeile = el('div', 'hs-verw-knoepfe');
		befehlZeile.appendChild(kopierKnopf);
		befehlZeile.appendChild(warte);
		befehlBox.appendChild(pre);
		befehlBox.appendChild(befehlZeile);
		box.appendChild(befehlBox);

		// Von Hand (aufklappbar)
		var hand = el('details', 'hs-verw-hand');
		hand.appendChild(el('summary', '', t('chat_manuell')));
		function feld(beschriftung, typ, platzhalter) {
			var z = el('label', 'hs-verw-feld');
			z.appendChild(el('span', 'hs-verw-feldname', beschriftung));
			var i = el('input');
			i.type = typ;
			if (platzhalter) { i.placeholder = platzhalter; }
			z.appendChild(i);
			hand.appendChild(z);
			return i;
		}
		var url = feld(t('chat_url'), 'url', 'http://assistent:18789');
		var tok = feld(t('chat_token'), 'password', '');
		tok.autocomplete = 'new-password';
		var pruefKnopf = el('button', '', t('chat_pruefen'));
		pruefKnopf.type = 'button';
		var handZeile = el('div', 'hs-verw-knoepfe');
		var handSpeichern = el('button', '', t('chat_speichern'));
		handSpeichern.type = 'button';
		handZeile.appendChild(handSpeichern);
		handZeile.appendChild(pruefKnopf);
		hand.appendChild(handZeile);
		box.appendChild(hand);

		// Aufbewahrung
		box.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('chat_aufbewahrung')));
		var aktiv = el('input'), archiv = el('input');
		[[aktiv, t('chat_tage_aktiv')], [archiv, t('chat_tage_archiv')]].forEach(function (p) {
			var z = el('label', 'hs-verw-feld');
			z.appendChild(el('span', 'hs-verw-feldname', p[1] + ' (' + t('chat_null') + ')'));
			p[0].type = 'number'; p[0].min = '0'; p[0].max = '3650';
			z.appendChild(p[0]);
			box.appendChild(z);
		});
		var zeile = el('div', 'hs-verw-knoepfe');
		var speichernKnopf = el('button', 'primary', t('chat_speichern'));
		speichernKnopf.type = 'button';
		var ausgabe = el('span', 'hs-verw-ausgabe');
		ausgabe.setAttribute('role', 'status');
		zeile.appendChild(speichernKnopf);
		zeile.appendChild(ausgabe);
		box.appendChild(zeile);
		wurzel.appendChild(box);

		function ausgeben(text, fehler) { ausgabe.textContent = text; ausgabe.className = 'hs-verw-ausgabe' + (fehler ? ' hs-verw-fehler' : ''); }
		var abfrageUhr = null, ablaufBis = 0;
		function zeigeStand(d) {
			stand.textContent = d.verbunden ? t('chat_status_ok').replace('{url}', d.url) : t('chat_status_nein');
			stand.className = 'hs-verw-stand ' + (d.verbunden ? 'hs-verw-ok' : 'hs-verw-offen');
			tok.placeholder = d.tokenGesetzt ? t('chat_token_gesetzt') : '';
		}
		function laden() {
			return fetch(adresse('/apps/heimstart/chat/einstellungen'), { credentials: 'same-origin', headers: kopf() })
				.then(function (r) { return r.json(); })
				.then(function (d) { zeigeStand(d); return d; });
		}
		laden().then(function (d) { url.value = d.url || ''; aktiv.value = d.tageAktiv; archiv.value = d.tageArchiv; })
			.catch(function () { ausgeben(t('speichern_fehler'), true); });

		// Verbinden: Code holen, Befehl zeigen, auf die Verbindung warten
		verbindenKnopf.addEventListener('click', function () {
			clearInterval(abfrageUhr);
			fetch(adresse('/apps/heimstart/chat/koppelcode'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: '{}' })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
				.then(function (d) {
					pre.textContent = d.befehl;
					befehlBox.hidden = false;
					ablaufBis = d.bis * 1000;
					warte.textContent = t('chat_wartet');
					var warVerbunden = stand.classList.contains('hs-verw-ok');
					var fertig = function () {
						clearInterval(abfrageUhr);
						befehlBox.hidden = true;
						laden().then(function (s) { url.value = s.url || ''; ausgeben(t('chat_verbunden')); });
					};
					abfrageUhr = setInterval(function () {
						if (Date.now() > ablaufBis) { clearInterval(abfrageUhr); warte.textContent = t('chat_abgelaufen'); return; }
						// Zwei Zeichen, dass es geklappt hat: der Code ist verbraucht, oder es steht jetzt eine Verbindung da, die vorher nicht da war
						fetch(adresse('/apps/heimstart/chat/koppelstand'), { credentials: 'same-origin', headers: kopf() })
							.then(function (r) { return r.json(); })
							.then(function (k) { if (!k.offen) { fertig(); } })
							.catch(function () { /* nächste Runde */ });
						laden().then(function (s) { if (s.verbunden && !warVerbunden) { fertig(); } }).catch(function () { /* nächste Runde */ });
					}, 2500);
				})
				.catch(function () { ausgeben(t('speichern_fehler'), true); });
		});
		kopierKnopf.addEventListener('click', function () {
			var fertig = function () { kopierKnopf.textContent = t('chat_kopiert'); setTimeout(function () { kopierKnopf.textContent = t('chat_kopieren'); }, 1500); };
			if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(pre.textContent).then(fertig, function () {}); }
			else { var r = document.createRange(); r.selectNodeContents(pre); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); }
		});

		// Von Hand speichern und prüfen
		handSpeichern.addEventListener('click', function () {
			fetch(adresse('/apps/heimstart/chat/einstellungen'), { method: 'POST', credentials: 'same-origin', headers: kopf(),
				body: JSON.stringify({ url: url.value, token: tok.value, tageAktiv: parseInt(aktiv.value, 10) || 0, tageArchiv: parseInt(archiv.value, 10) || 0 }) })
				.then(function (r) { if (r.status === 400) { throw new Error('adresse'); } if (!r.ok) { throw new Error('http'); } ausgeben(t('gespeichert')); tok.value = ''; return laden(); })
				.catch(function (e) { ausgeben(e && e.message === 'adresse' ? t('adresse_falsch') : t('speichern_fehler'), true); });
		});
		speichernKnopf.addEventListener('click', function () { handSpeichern.click(); });
		pruefKnopf.addEventListener('click', function () {
			ausgeben('…');
			fetch(adresse('/apps/heimstart/chat/pruefen'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ url: url.value, token: tok.value }) })
				.then(function (r) { return r.json(); })
				.then(function (d) { ausgeben(t('ergebnis_' + d.ergebnis) || t('ergebnis_fehler'), d.ergebnis !== 'ok'); })
				.catch(function () { ausgeben(t('ergebnis_fehler'), true); });
		});
	}

	// ---------- Agenten: Sprachmodell, vorgefertigte Agenten, Regeln für eigene ----------
	function agentenBereich() {
		var E = window.HeimstartAgentEditor;
		if (!E) { return; }
		var box = el('div', 'hs-verw-agenten');
		box.id = 'hs-verw-agenten';
		box.appendChild(el('h2', 'hs-verw-abstand2', 'Heimstart – ' + t('ag_titel')));
		box.appendChild(el('p', 'settings-hint', t('ag_einleitung')));
		var stand = el('p', 'hs-verw-stand');
		stand.setAttribute('role', 'status');
		box.appendChild(stand);

		function feld(beschriftung, eingabe) {
			var z = el('label', 'hs-verw-feld');
			z.appendChild(el('span', 'hs-verw-feldname', beschriftung));
			z.appendChild(eingabe);
			box.appendChild(z);
			return eingabe;
		}
		var url = el('input'); url.type = 'url'; url.placeholder = 'http://litellm:4000/v1';
		feld(t('ag_url'), url);
		var key = el('input'); key.type = 'password'; key.autocomplete = 'new-password';
		feld(t('ag_key'), key);
		var modell = el('input'); modell.type = 'text'; modell.setAttribute('list', 'hs-verw-modelle'); modell.autocomplete = 'off';
		var modellListe = el('datalist'); modellListe.id = 'hs-verw-modelle';
		feld(t('ag_modell'), modell).parentNode.appendChild(modellListe);
		var denken = el('select');
		[['', t('ag_denken_aus')], ['low', t('ag_low')], ['medium', t('ag_medium')], ['high', t('ag_high')], ['xhigh', t('ag_xhigh')]].forEach(function (p) {
			var o = el('option', '', p[1]); o.value = p[0]; denken.appendChild(o);
		});
		feld(t('ag_denken'), denken);
		var zeile = el('div', 'hs-verw-knoepfe');
		var speichernKnopf = el('button', 'primary', t('chat_speichern')); speichernKnopf.type = 'button';
		var pruefKnopf = el('button', '', t('ag_pruefen')); pruefKnopf.type = 'button';
		var ausgabe = el('span', 'hs-verw-ausgabe'); ausgabe.setAttribute('role', 'status');
		zeile.appendChild(speichernKnopf); zeile.appendChild(pruefKnopf); zeile.appendChild(ausgabe);
		box.appendChild(zeile);

		// Internet: Suchmaschine
		box.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('ag_internet')));
		box.appendChild(el('p', 'settings-hint', t('ag_internet_hinweis')));
		var sucheUrl = el('input'); sucheUrl.type = 'url'; sucheUrl.placeholder = 'http://searxng:8080';
		feld(t('ag_suche_url'), sucheUrl);
		var strengWahl = el('select');
		['alle', 'immer', 'aus'].forEach(function (st) { var o = el('option', '', t('ag_streng_' + st)); o.value = st; strengWahl.appendChild(o); });
		feld(t('ag_streng'), strengWahl);
		box.appendChild(el('p', 'settings-hint', t('ag_streng_hinweis')));
		var sucheZeile = el('div', 'hs-verw-knoepfe');
		var sucheKnopf = el('button', '', t('chat_speichern')); sucheKnopf.type = 'button';
		var sucheAusgabe = el('span', 'hs-verw-ausgabe'); sucheAusgabe.setAttribute('role', 'status');
		sucheZeile.appendChild(sucheKnopf); sucheZeile.appendChild(sucheAusgabe);
		box.appendChild(sucheZeile);

		// Wiederkehrende Aufgaben (0.11.0)
		box.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('ag_aufgaben')));
		box.appendChild(el('p', 'settings-hint', t('ag_aufgaben_hinweis')));
		var aufgabenWahl = el('select');
		[0, 3, 5, 10].forEach(function (n) { var o = el('option', '', n === 0 ? t('ag_aufgaben_aus') : String(n)); o.value = String(n); aufgabenWahl.appendChild(o); });
		feld(t('ag_aufgaben_max'), aufgabenWahl);
		var aufgabenAusgabe = el('span', 'hs-verw-ausgabe'); aufgabenAusgabe.setAttribute('role', 'status');
		var aufgabenZeile = el('div', 'hs-verw-knoepfe');
		aufgabenZeile.appendChild(aufgabenAusgabe);
		box.appendChild(aufgabenZeile);

		// Vorgefertigte Agenten
		box.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('ag_vorgefertigt')));
		box.appendChild(el('p', 'settings-hint', t('ag_vorgefertigt_hinweis')));
		var liste = el('ul', 'hs-verw-liste hs-verw-agentenliste');
		box.appendChild(liste);
		var neuZeile = el('div', 'hs-verw-knoepfe');
		var neuKnopf = el('button', '', '+ ' + t('ag_neu')); neuKnopf.type = 'button';
		neuZeile.appendChild(neuKnopf);
		box.appendChild(neuZeile);
		var editor = el('div', 'hs-verw-editor');
		editor.hidden = true;
		box.appendChild(editor);

		// Eigene Agenten der Konten
		box.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('ag_eigene')));
		function haken(beschriftung, info) {
			var z = el('label', 'hs-verw-label hs-verw-haken-zeile');
			var b = el('input'); b.type = 'checkbox';
			z.appendChild(b);
			var tx = el('span', 'hs-verw-text');
			tx.appendChild(el('span', 'hs-verw-name', beschriftung));
			if (info) { tx.appendChild(el('span', 'hs-verw-info', info)); }
			z.appendChild(tx);
			return { zeile: z, box: b };
		}
		var eigene = haken(t('ag_eigene_an')), teilen = haken(t('ag_teilen_an'));
		box.appendChild(eigene.zeile);
		box.appendChild(teilen.zeile);
		box.appendChild(el('p', 'hs-verw-feldname hs-verw-unter', t('ag_werkzeuge_eigene')));
		var wListe = el('div', 'hs-verw-werkzeuge');
		box.appendChild(wListe);
		var internetWahl = el('select');
		['aus', 'liste', 'alle'].forEach(function (st) { var o = el('option', '', E.stufeName(st)); o.value = st; internetWahl.appendChild(o); });
		feld(t('ag_internet_eigene'), internetWahl);
		var regelAusgabe = el('p', 'hs-verw-ausgabe'); regelAusgabe.setAttribute('role', 'status');
		box.appendChild(regelAusgabe);
		wurzel.appendChild(box);

		var d = null, werkzeugHaken = {};
		function ausgeben(ziel, text, fehler) { ziel.textContent = text; ziel.className = 'hs-verw-ausgabe' + (fehler ? ' hs-verw-fehler' : ''); }
		function laden() {
			return fetch(adresse('/apps/heimstart/agenten/verwaltung'), { credentials: 'same-origin', headers: kopf() })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
				.then(function (x) { d = x; zeichnen(); return x; });
		}
		function zeichnen() {
			stand.textContent = d.verbunden ? t('ag_status_ok').replace('{m}', d.modell) : t('ag_status_nein');
			stand.className = 'hs-verw-stand ' + (d.verbunden ? 'hs-verw-ok' : 'hs-verw-offen');
			key.placeholder = d.keyGesetzt ? t('chat_token_gesetzt') : '';
			eigene.box.checked = !!d.eigene;
			teilen.box.checked = !!d.teilen;
			internetWahl.value = d.internet || 'aus';
			strengWahl.value = d.streng || 'alle';
			aufgabenWahl.value = String(d.aufgabenMax === undefined ? 5 : d.aufgabenMax);
			wListe.textContent = '';
			werkzeugHaken = {};
			d.werkzeuge.forEach(function (w) {
				var h = haken(E.text('w_' + w.id), w.verfuegbar === false ? E.text('nicht_da') : E.text('i_' + w.id).replace('{o}', t('ag_ordner')));
				h.box.checked = d.werkzeugeEigene.indexOf(w.id) >= 0;
				h.box.addEventListener('change', regelnSpeichern);
				werkzeugHaken[w.id] = h.box;
				wListe.appendChild(h.zeile);
			});
			listeZeichnen();
		}
		var gruppenName = {};
		function listeZeichnen() {
			(d.gruppen || []).forEach(function (g) { gruppenName[g.id] = g.name; });
			liste.textContent = '';
			if (!d.vorgefertigte.length) { liste.appendChild(el('li', 'hs-verw-leer', t('ag_leer'))); }
			d.vorgefertigte.forEach(function (a) {
				var li = el('li', 'hs-verw-zeile');
				li.id = 'agent-' + a.id;
				var z = el('div', 'hs-verw-label hs-verw-agent');
				z.appendChild(E.symbol(a, 'mittel'));
				var tx = el('span', 'hs-verw-text');
				var nm = el('span', 'hs-verw-name', a.name);
				if (a.motor === 'openclaw') { nm.appendChild(el('span', 'hs-verw-marke', t('ag_openclaw'))); }
				tx.appendChild(nm);
				var fuer = a.freigabe && a.freigabe.alle ? t('ag_fuer_alle')
					: (a.freigabe && a.freigabe.gruppen.length ? t('ag_fuer_gruppen').replace('{g}', a.freigabe.gruppen.map(function (g) { return gruppenName[g] || g; }).join(', ')) : t('ag_fuer_niemand'));
				tx.appendChild(el('span', 'hs-verw-info', (a.beschreibung ? a.beschreibung + ' · ' : '') + fuer));
				z.appendChild(tx);
				var b = el('button', 'hs-verw-bearbeiten', t('ag_bearbeiten')); b.type = 'button';
				b.addEventListener('click', function () { editorOeffnen(a); });
				z.appendChild(b);
				li.appendChild(z);
				liste.appendChild(li);
			});
		}
		function editorOeffnen(a) {
			editor.hidden = false;
			neuZeile.hidden = true;
			E.oeffnen(editor, {
				agent: a, werkzeuge: d.werkzeuge, gruppen: d.gruppen, verwaltung: true, openclaw: d.openclaw, ordner: t('ag_ordner'),
				internetMax: 'alle', suche: !!d.sucheUrl,
				speichern: function (daten) {
					return fetch(adresse('/apps/heimstart/agenten' + (a ? '/' + a.id : '')), { method: a ? 'PUT' : 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ agent: daten }) })
						.then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }, function () { return { ok: false, j: null }; }); })
						.then(function (x) { if (!x.ok) { throw (x.j && x.j.fehler) || 'fehler'; } schliessen(); return laden(); });
				},
				loeschen: a ? function () {
					return fetch(adresse('/apps/heimstart/agenten/' + a.id), { method: 'DELETE', credentials: 'same-origin', headers: kopf() })
						.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } schliessen(); return laden(); });
				} : null,
				schliessen: schliessen
			});
			editor.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
		}
		function schliessen() { editor.hidden = true; editor.textContent = ''; neuZeile.hidden = false; }
		neuKnopf.addEventListener('click', function () { editorOeffnen(null); });

		function alles() {
			return { url: url.value.trim(), key: key.value, modell: modell.value.trim(), denken: denken.value, eigene: eigene.box.checked, teilen: teilen.box.checked,
				werkzeugeEigene: Object.keys(werkzeugHaken).filter(function (g) { return werkzeugHaken[g].checked; }),
				internet: internetWahl.value, sucheUrl: sucheUrl.value.trim(), streng: strengWahl.value, aufgabenMax: parseInt(aufgabenWahl.value, 10) };
		}
		function senden(ziel) {
			return fetch(adresse('/apps/heimstart/agenten/verwaltung'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify(alles()) })
				.then(function (r) { if (r.status === 400) { throw new Error('adresse'); } if (!r.ok) { throw new Error('http'); } ausgeben(ziel, t('gespeichert')); key.value = ''; return laden(); })
				.catch(function (e) { ausgeben(ziel, e && e.message === 'adresse' ? t('adresse_falsch') : t('speichern_fehler'), true); });
		}
		function regelnSpeichern() { senden(regelAusgabe); }
		eigene.box.addEventListener('change', regelnSpeichern);
		internetWahl.addEventListener('change', regelnSpeichern);
		sucheKnopf.addEventListener('click', function () { senden(sucheAusgabe); });
		strengWahl.addEventListener('change', function () { senden(sucheAusgabe); });
		aufgabenWahl.addEventListener('change', function () { senden(aufgabenAusgabe); });
		teilen.box.addEventListener('change', regelnSpeichern);
		speichernKnopf.addEventListener('click', function () { senden(ausgabe); });
		pruefKnopf.addEventListener('click', function () {
			ausgeben(ausgabe, '…');
			fetch(adresse('/apps/heimstart/agenten/pruefen'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ url: url.value.trim(), key: key.value }) })
				.then(function (r) { return r.json(); })
				.then(function (x) {
					modellListe.textContent = '';
					(x.modelle || []).forEach(function (m) { var o = el('option'); o.value = m; modellListe.appendChild(o); });
					var m = modell.value.trim();
					if (x.ergebnis === 'ok' && m && x.modelle && x.modelle.length && x.modelle.indexOf(m) < 0) { ausgeben(ausgabe, t('ag_ergebnis_modell').replace('{m}', m), true); return; }
					ausgeben(ausgabe, t('ag_ergebnis_' + x.ergebnis) || t('ag_ergebnis_fehler'), x.ergebnis !== 'ok');
				})
				.catch(function () { ausgeben(ausgabe, t('ag_ergebnis_fehler'), true); });
		});
		laden().then(function (x) {
			url.value = x.url || ''; modell.value = x.modell || ''; denken.value = x.denken || ''; sucheUrl.value = x.sucheUrl || '';
			// Aus dem Chat kommend (Zahnrad an einem vorgefertigten Agenten): gleich dessen Formular öffnen
			var m = /^#agent-(\d+)$/.exec(location.hash);
			var ziel = m ? x.vorgefertigte.filter(function (a) { return a.id === parseInt(m[1], 10); })[0] : null;
			if (ziel) { editorOeffnen(ziel); } else if (location.hash === '#hs-verw-agenten' || location.hash === '#hs-verw-chat') {
				var anker = document.getElementById(location.hash.slice(1));
				if (anker) { anker.scrollIntoView({ block: 'start' }); }
			}
		}).catch(function () { ausgeben(ausgabe, t('speichern_fehler'), true); });
	}

	/*
	 * Name und Logo der Firma (0.13.0, Matthias: „Der Firmenname und das Logo sollen vom Admin angepasst werden können“). Gespeichert wird
	 * über die Schnittstelle der App theming (dieselbe wie unter „Design“), der Schalter „Namen zeigen“ bei heimstart (/marke). Danach lädt
	 * diese Seite das Stylesheet /marke.css neu, die Kopfleiste zeigt die Änderung sofort.
	 */
	function markeBereich() {
		var box = el('div', 'hs-verw-markenbox');
		box.id = 'hs-verw-marke';
		box.appendChild(el('h2', '', 'Heimstart – ' + t('mk_titel')));
		box.appendChild(el('p', 'settings-hint', t('mk_einleitung')));

		var vorschau = el('div', 'hs-verw-vorschau');
		vorschau.setAttribute('aria-label', t('mk_vorschau'));
		var vLogo = el('span', 'hs-verw-vorschau-logo');
		var vName = el('span', 'hs-verw-vorschau-name');
		vorschau.appendChild(vLogo);
		vorschau.appendChild(vName);
		box.appendChild(vorschau);

		var nameFeld = el('label', 'hs-verw-feld');
		nameFeld.appendChild(el('span', 'hs-verw-feldname', t('mk_name')));
		var name = el('input');
		name.type = 'text';
		name.maxLength = 250;
		name.autocomplete = 'organization';
		nameFeld.appendChild(name);
		box.appendChild(nameFeld);
		var nameZeile = el('div', 'hs-verw-knoepfe');
		var nameKnopf = el('button', 'primary', t('mk_name_speichern'));
		nameKnopf.type = 'button';
		nameZeile.appendChild(nameKnopf);
		box.appendChild(nameZeile);

		var logoFeld = el('div', 'hs-verw-feld');
		logoFeld.appendChild(el('span', 'hs-verw-feldname', t('mk_logo')));
		logoFeld.appendChild(el('span', 'hs-verw-info', t('mk_logo_hinweis')));
		var datei = el('input');
		datei.type = 'file';
		datei.accept = '.svg,.png,.jpg,.jpeg,.webp,.gif,image/svg+xml,image/png,image/jpeg,image/webp,image/gif';
		datei.hidden = true;
		var logoKnopf = el('button', '', t('mk_logo_waehlen'));
		logoKnopf.type = 'button';
		logoKnopf.addEventListener('click', function () { datei.click(); });
		var logoZeile = el('div', 'hs-verw-knoepfe');
		logoZeile.appendChild(logoKnopf);
		logoZeile.appendChild(datei);
		logoFeld.appendChild(logoZeile);
		box.appendChild(logoFeld);

		var zeigen = el('label', 'hs-verw-label hs-verw-haken-zeile');
		var zeigenBox = el('input');
		zeigenBox.type = 'checkbox';
		zeigen.appendChild(zeigenBox);
		var zeigenText = el('span', 'hs-verw-text');
		zeigenText.appendChild(el('span', '', t('mk_name_zeigen')));
		zeigenText.appendChild(el('span', 'hs-verw-info', t('mk_name_zeigen_info')));
		zeigen.appendChild(zeigenText);
		box.appendChild(zeigen);

		var ausgabe = el('p', 'hs-verw-ausgabe');
		ausgabe.setAttribute('role', 'status');
		box.appendChild(ausgabe);
		var design = el('p', 'settings-hint');
		var designLink = el('a', '', t('mk_design') + ' ↗');
		designLink.href = adresse('/index.php/settings/admin/theming');
		design.appendChild(designLink);
		box.appendChild(design);
		wurzel.appendChild(box);

		function ausgeben(text, fehler) { ausgabe.textContent = text; ausgabe.className = 'hs-verw-ausgabe' + (fehler ? ' hs-verw-fehler' : ''); }
		function zeigeStand(d) {
			name.value = d.name || '';
			zeigenBox.checked = d.nameZeigen !== false;
			vName.textContent = d.nameZeigen !== false ? (d.name || '') : '';
			vLogo.style.backgroundImage = d.logo ? 'url("' + d.logo + '")' : '';
			vLogo.style.width = Math.round(Math.min(168, 34 * Math.max(1, d.verhaeltnis || 1))) + 'px';
			// Die Kopfleiste dieser Seite gleich mitnehmen: das Stylesheet mit der neuen Adresse laden
			var link = document.querySelector('link[href*="/heimstart/marke.css"]');
			if (link && d.css && link.getAttribute('href') !== d.css) { link.setAttribute('href', d.css); }
			// … und das Logo selbst: die Variablen kommen aus dem Stylesheet des Designs, das diese Seite nicht neu lädt
			if (d.logo) {
				document.body.style.setProperty('--image-logo', 'url("' + d.logo + '")');
				document.body.style.setProperty('--image-logoheader', 'url("' + d.logo + '")');
			}
		}
		function stand() {
			return fetch(adresse('/apps/heimstart/marke'), { credentials: 'same-origin', headers: kopf() })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
				.then(zeigeStand);
		}
		stand().catch(function () { ausgeben(t('speichern_fehler'), true); });

		nameKnopf.addEventListener('click', function () {
			var wert = name.value.trim();
			if (!wert) { ausgeben(t('mk_name_leer'), true); name.focus(); return; }
			nameKnopf.disabled = true;
			fetch(adresse('/apps/theming/ajax/updateStylesheet'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ setting: 'name', value: wert }) })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return stand(); })
				.then(function () { ausgeben(t('gespeichert')); })
				.catch(function () { ausgeben(t('speichern_fehler'), true); })
				.then(function () { nameKnopf.disabled = false; });
		});
		datei.addEventListener('change', function () {
			var f = datei.files && datei.files[0];
			if (!f) { return; }
			// Als Logo (Anmeldeseite, Startseite) und als Logo der Kopfleiste (öffentliche Freigaben und alles, was nicht marke.css liest)
			function hochladen(schluessel) {
				var form = new FormData();
				form.append('key', schluessel);
				form.append('image', f);
				var h = kopf();
				delete h['Content-Type'];   // der Browser setzt multipart mit Grenze selbst
				return fetch(adresse('/apps/theming/ajax/uploadImage'), { method: 'POST', credentials: 'same-origin', headers: h, body: form })
					.then(function (r) {
						return r.json().catch(function () { return {}; }).then(function (d) {
							if (!r.ok || (d && d.status && d.status !== 'success')) { throw new Error((d && d.data && d.data.message) || ('HTTP ' + r.status)); }
						});
					});
			}
			logoKnopf.disabled = true;
			hochladen('logo')
				.then(function () { return hochladen('logoheader'); })
				.then(function () { return stand(); })
				.then(function () { ausgeben(t('gespeichert')); })
				.catch(function (e) { ausgeben(t('mk_logo_fehler').replace('{m}', e && e.message ? e.message : '?'), true); })
				.then(function () { logoKnopf.disabled = false; datei.value = ''; });
		});
		zeigenBox.addEventListener('change', function () {
			zeigenBox.disabled = true;
			fetch(adresse('/apps/heimstart/marke'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ nameZeigen: zeigenBox.checked }) })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
				.then(function (d) { zeigeStand(d); ausgeben(t('gespeichert')); })
				.catch(function () { zeigenBox.checked = !zeigenBox.checked; ausgeben(t('speichern_fehler'), true); })
				.then(function () { zeigenBox.disabled = false; });
		});
	}

	function start() {
		wurzel = document.getElementById('heimstart-verwaltung');
		if (!wurzel) { return; }
		markeBereich();
		wurzel.appendChild(el('h2', 'hs-verw-abstand2', 'Heimstart – ' + t('titel')));
		wurzel.appendChild(el('p', 'settings-hint', t('einleitung')));
		status = el('p', 'hs-verw-status', t('lade'));
		status.setAttribute('role', 'status');
		wurzel.appendChild(status);
		var kopfFrei = el('div', 'hs-verw-kopf');
		kopfFrei.appendChild(el('h3', 'hs-verw-abschnitt', t('frei_titel')));
		zaehler = el('span', 'hs-verw-zaehler');
		kopfFrei.appendChild(zaehler);
		wurzel.appendChild(kopfFrei);
		freiListe = el('ul', 'hs-verw-liste');
		wurzel.appendChild(freiListe);
		wurzel.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('such_titel')));
		var kopfSuche = el('div', 'hs-verw-kopf');
		suchfeld = el('input', 'hs-verw-suche');
		suchfeld.type = 'search';
		suchfeld.placeholder = t('suche');
		suchfeld.setAttribute('aria-label', t('suche_label'));
		suchfeld.addEventListener('input', zeichnen);
		kopfSuche.appendChild(suchfeld);
		wurzel.appendChild(kopfSuche);
		liste = el('ul', 'hs-verw-liste');
		wurzel.appendChild(liste);
		chatBereich();
		agentenBereich();
		laden();
	}

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
