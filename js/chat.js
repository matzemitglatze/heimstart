/*
 * KI-Chat in der Kopfleiste (17.12.2026, Wunsch von Matthias): Ein Symbol ersetzt die Glocke der Benachrichtigungen und öffnet ein
 * Fenster am rechten Rand, ohne die Seite zu verlassen. Ist gerade eine Datei offen (Excel, Word, Text im Editor oder in der
 * Dateien-App), steht sie als „Kontext“ im Fenster: Der Agent bekommt ihren Inhalt, gelesen mit den Rechten des Kontos
 * (ChatController.php). Gespräche lassen sich neu beginnen, archivieren und löschen; ältere löscht der Server selbst
 * (BackgroundJob/Aufraeumen.php).
 *
 * Agenten (0.9.0, 18.12.2026): Oben im Fenster wählt man, mit wem man spricht: den Assistenten (OpenClaw, wie in Talk), vorgefertigte
 * Agenten des Administrators, eigene oder mit einem geteilte. Mit @Name holt man einen weiteren Agenten ins Gespräch; es antwortet nur,
 * wer genannt ist, und Agenten antworten nie aufeinander. Eigene Agenten legt man im Fenster an (agenteditor.js).
 * Die Seite lädt dieses Skript nur, wenn der Assistent oder das Sprachmodell der Agenten eingerichtet ist (Listener); sonst bleibt die Glocke.
 *
 * Wiederkehrende Aufgaben (0.11.0, 19.12.2026): eigene Ansichten „Aufgaben“ (Liste) und „Aufgabe“ (Formular, aufgaben.js), erreichbar über
 * die Liste der Gespräche und die Zeile oben in einem Aufgaben-Gespräch. Schlägt ein Agent eine Aufgabe vor, erscheint eine Karte zum
 * Anlegen. Neue Ergebnisse zeigt ein Punkt am Chat-Symbol (die Glocke ist ja ausgeblendet); der Link einer Benachrichtigung (#hs-chat-<id>)
 * öffnet das Gespräch.
 */
(function () {
	'use strict';

	function ladeZustand() {
		try {
			var feld = document.getElementById('initial-state-heimstart-chat');
			if (feld) { return JSON.parse(decodeURIComponent(escape(atob(feld.value)))); }
		} catch (e) { /* kein Chat */ }
		return null;
	}
	var ZUSTAND = ladeZustand();
	if (!ZUSTAND) { return; }
	var NAME = ZUSTAND.name || 'Assistent';

	var TEXTE = {
		de: { chat: 'Assistent', neu: 'Neues Gespräch', neu_titel: 'Neues Gespräch', verlauf: 'Gespräche', zu: 'Schließen', zurueck: 'Zurück zum Gespräch',
			archivieren: 'Archivieren', herausholen: 'Aus dem Archiv holen', loeschen: 'Löschen', archiv: 'Archiv', aktuell: 'Aktuell', liste_leer: 'Noch keine Gespräche.',
			schreib: 'Schreib {n} …', senden: 'Senden', denkt: '{n} denkt nach …', arbeitet: '{n} arbeitet daran … das kann eine Weile dauern',
			fehler_antwort: 'Keine Antwort bekommen. Bitte gleich noch einmal versuchen.', fehler_senden: 'Die Nachricht ging nicht raus. Bitte gleich noch einmal versuchen.',
			nicht_eingerichtet: 'Der Assistent ist noch nicht eingerichtet.', zu_lang: 'Die Nachricht ist zu lang.', laeuft: 'Die letzte Antwort läuft noch. Bitte einen Moment warten.',
			kontext: 'Kontext', kontext_an: 'Der Assistent sieht den Inhalt dieser Datei. Antippen schaltet den Kontext aus.', kontext_aus: 'Kontext aus. Antippen schaltet ihn wieder ein.',
			gruss: 'Wie kann ich helfen?', sicht: 'Offen ist „{d}“. Frag mich dazu.', vorschlag_datei_1: 'Fasse den Inhalt zusammen', vorschlag_datei_2: 'Was fällt dir auf?',
			vorschlag_1: 'Was steht heute an?', vorschlag_2: 'Hilf mir, einen Text zu schreiben', alt: 'Gespräche werden nach {a} Tagen ohne neue Nachricht gelöscht, archivierte nach {b} Tagen.',
			alt_aktiv: 'Gespräche werden nach {a} Tagen ohne neue Nachricht gelöscht.', jetzt: 'gerade eben', gestern: 'gestern', kopieren: 'Kopieren', kopiert: 'Kopiert', loeschen_frage: 'Gespräch löschen?' },
		en: { chat: 'Assistant', neu: 'New conversation', neu_titel: 'New conversation', verlauf: 'Conversations', zu: 'Close', zurueck: 'Back to the conversation',
			archivieren: 'Archive', herausholen: 'Restore from archive', loeschen: 'Delete', archiv: 'Archive', aktuell: 'Recent', liste_leer: 'No conversations yet.',
			schreib: 'Message {n} …', senden: 'Send', denkt: '{n} is thinking …', arbeitet: '{n} is working on it … this may take a while',
			fehler_antwort: 'No reply received. Please try again in a moment.', fehler_senden: 'The message could not be sent. Please try again in a moment.',
			nicht_eingerichtet: 'The assistant is not set up yet.', zu_lang: 'The message is too long.', laeuft: 'The last reply is still running. Please wait a moment.',
			kontext: 'Context', kontext_an: 'The assistant sees the content of this file. Tap to turn the context off.', kontext_aus: 'Context off. Tap to turn it on again.',
			gruss: 'How can I help?', sicht: '“{d}” is open. Ask me about it.', vorschlag_datei_1: 'Summarise the content', vorschlag_datei_2: 'What stands out?',
			vorschlag_1: 'What is on today?', vorschlag_2: 'Help me write a text', alt: 'Conversations are deleted after {a} days without a new message, archived ones after {b} days.',
			alt_aktiv: 'Conversations are deleted after {a} days without a new message.', jetzt: 'just now', gestern: 'yesterday', kopieren: 'Copy', kopiert: 'Copied', loeschen_frage: 'Delete conversation?' },
		es: { chat: 'Asistente', neu: 'Nueva conversación', neu_titel: 'Nueva conversación', verlauf: 'Conversaciones', zu: 'Cerrar', zurueck: 'Volver a la conversación',
			archivieren: 'Archivar', herausholen: 'Sacar del archivo', loeschen: 'Eliminar', archiv: 'Archivo', aktuell: 'Recientes', liste_leer: 'Aún no hay conversaciones.',
			schreib: 'Escribe a {n} …', senden: 'Enviar', denkt: '{n} está pensando …', arbeitet: '{n} está en ello … puede tardar un poco',
			fehler_antwort: 'No hubo respuesta. Vuelve a intentarlo en un momento.', fehler_senden: 'El mensaje no se pudo enviar. Vuelve a intentarlo en un momento.',
			nicht_eingerichtet: 'El asistente aún no está configurado.', zu_lang: 'El mensaje es demasiado largo.', laeuft: 'La última respuesta aún está en curso. Espera un momento.',
			kontext: 'Contexto', kontext_an: 'El asistente ve el contenido de este archivo. Toca para desactivar el contexto.', kontext_aus: 'Contexto desactivado. Toca para activarlo de nuevo.',
			gruss: '¿En qué puedo ayudar?', sicht: '«{d}» está abierto. Pregúntame sobre él.', vorschlag_datei_1: 'Resume el contenido', vorschlag_datei_2: '¿Qué te llama la atención?',
			vorschlag_1: '¿Qué hay hoy?', vorschlag_2: 'Ayúdame a escribir un texto', alt: 'Las conversaciones se eliminan tras {a} días sin mensajes nuevos, las archivadas tras {b} días.',
			alt_aktiv: 'Las conversaciones se eliminan tras {a} días sin mensajes nuevos.', jetzt: 'ahora mismo', gestern: 'ayer', kopieren: 'Copiar', kopiert: 'Copiado', loeschen_frage: '¿Eliminar la conversación?' },
		fr: { chat: 'Assistant', neu: 'Nouvelle conversation', neu_titel: 'Nouvelle conversation', verlauf: 'Conversations', zu: 'Fermer', zurueck: 'Retour à la conversation',
			archivieren: 'Archiver', herausholen: "Sortir de l'archive", loeschen: 'Supprimer', archiv: 'Archive', aktuell: 'Récentes', liste_leer: "Pas encore de conversation.",
			schreib: 'Écris à {n} …', senden: 'Envoyer', denkt: '{n} réfléchit …', arbeitet: "{n} s'en occupe … cela peut prendre un moment",
			fehler_antwort: 'Pas de réponse. Réessaie dans un instant.', fehler_senden: "Le message n'a pas pu être envoyé. Réessaie dans un instant.",
			nicht_eingerichtet: "L'assistant n'est pas encore configuré.", zu_lang: 'Le message est trop long.', laeuft: 'La dernière réponse est encore en cours. Patiente un instant.',
			kontext: 'Contexte', kontext_an: "L'assistant voit le contenu de ce fichier. Touche pour désactiver le contexte.", kontext_aus: 'Contexte désactivé. Touche pour le réactiver.',
			gruss: 'Comment puis-je aider ?', sicht: '« {d} » est ouvert. Pose-moi des questions dessus.', vorschlag_datei_1: 'Résume le contenu', vorschlag_datei_2: "Qu'est-ce qui te frappe ?",
			vorschlag_1: "Qu'y a-t-il aujourd'hui ?", vorschlag_2: 'Aide-moi à écrire un texte', alt: "Les conversations sont supprimées après {a} jours sans nouveau message, celles archivées après {b} jours.",
			alt_aktiv: 'Les conversations sont supprimées après {a} jours sans nouveau message.', jetzt: "à l'instant", gestern: 'hier', kopieren: 'Copier', kopiert: 'Copié', loeschen_frage: 'Supprimer la conversation ?' }
	};
	var TEXTE_AGENTEN = {
		de: { agenten: 'Agenten', agent_waehlen: 'Mit wem möchtest du sprechen?', vorgefertigt: 'Für alle', eigene: 'Deine Agenten', geteilt: 'Mit dir geteilt', von: 'von {v}',
			erstellen: 'Eigenen Agenten erstellen', at_hinweis: 'Mit @Name holst du einen weiteren Agenten ins Gespräch.', bearbeiten: 'Bearbeiten', kein_agent: 'Noch kein Agent eingerichtet.',
			schreib_agent: 'Nachricht an {n} …', at_liste: 'Agenten vorschlagen', werkzeuge_spur: 'Benutzt',
			spur_dateien_suchen: 'Dateien gesucht', spur_ordner_zeigen: 'Ordner angesehen', spur_datei_lesen: 'Datei gelesen', spur_datei_anlegen: 'Datei angelegt',
			spur_termine_lesen: 'Termine gelesen', spur_termin_anlegen: 'Termin eingetragen', spur_kontakte_suchen: 'Kontakte gesucht', spur_wissen_fragen: 'Wissen befragt', spur_fehler: 'ging nicht', spur_zitat: '„{d}“' },
		en: { agenten: 'Agents', agent_waehlen: 'Who do you want to talk to?', vorgefertigt: 'For everyone', eigene: 'Your agents', geteilt: 'Shared with you', von: 'from {v}',
			erstellen: 'Create your own agent', at_hinweis: 'Use @name to bring another agent into the conversation.', bearbeiten: 'Edit', kein_agent: 'No agent set up yet.',
			schreib_agent: 'Message {n} …', at_liste: 'Suggest agents', werkzeuge_spur: 'Used',
			spur_dateien_suchen: 'searched files', spur_ordner_zeigen: 'looked into a folder', spur_datei_lesen: 'read a file', spur_datei_anlegen: 'created a file',
			spur_termine_lesen: 'read events', spur_termin_anlegen: 'added an event', spur_kontakte_suchen: 'searched contacts', spur_wissen_fragen: 'asked the knowledge search', spur_fehler: 'failed', spur_zitat: '“{d}”' },
		es: { agenten: 'Agentes', agent_waehlen: '¿Con quién quieres hablar?', vorgefertigt: 'Para todos', eigene: 'Tus agentes', geteilt: 'Compartidos contigo', von: 'de {v}',
			erstellen: 'Crear tu propio agente', at_hinweis: 'Con @nombre llamas a otro agente a la conversación.', bearbeiten: 'Editar', kein_agent: 'Aún no hay ningún agente.',
			schreib_agent: 'Mensaje para {n} …', at_liste: 'Sugerir agentes', werkzeuge_spur: 'Usado',
			spur_dateien_suchen: 'buscó archivos', spur_ordner_zeigen: 'miró una carpeta', spur_datei_lesen: 'leyó un archivo', spur_datei_anlegen: 'creó un archivo',
			spur_termine_lesen: 'leyó citas', spur_termin_anlegen: 'añadió una cita', spur_kontakte_suchen: 'buscó contactos', spur_wissen_fragen: 'consultó el conocimiento', spur_fehler: 'falló', spur_zitat: '«{d}»' },
		fr: { agenten: 'Agents', agent_waehlen: 'À qui veux-tu parler ?', vorgefertigt: 'Pour tous', eigene: 'Tes agents', geteilt: 'Partagés avec toi', von: 'de {v}',
			erstellen: 'Créer ton propre agent', at_hinweis: 'Avec @nom, tu fais entrer un autre agent dans la conversation.', bearbeiten: 'Modifier', kein_agent: "Aucun agent n'est encore configuré.",
			schreib_agent: 'Message pour {n} …', at_liste: 'Proposer des agents', werkzeuge_spur: 'Utilisé',
			spur_dateien_suchen: 'a cherché des fichiers', spur_ordner_zeigen: 'a regardé un dossier', spur_datei_lesen: 'a lu un fichier', spur_datei_anlegen: 'a créé un fichier',
			spur_termine_lesen: 'a lu les rendez-vous', spur_termin_anlegen: 'a ajouté un rendez-vous', spur_kontakte_suchen: 'a cherché des contacts', spur_wissen_fragen: 'a consulté le savoir', spur_fehler: 'a échoué', spur_zitat: '« {d} »' }
	};
	Object.keys(TEXTE_AGENTEN).forEach(function (l) { Object.keys(TEXTE_AGENTEN[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_AGENTEN[l][k]; }); });
	// Neu in 0.10.0: Knöpfe in der Auswahl, Details eines Agenten, Anfragen (Rechte, Änderungen an Dateien), Internet
	var TEXTE_ANFRAGEN = {
		de: { einstellungen: 'Einstellungen', details: 'Was darf dieser Agent?', darf: 'Darf', darf_nichts: 'Arbeitet nur mit dem, was im Gespräch steht.',
			internet: 'Internet', seiten: 'Erlaubte Seiten', mit_sprechen: 'Mit {a} sprechen', d_assistent: 'Der allgemeine Helfer dieser Cloud. Was er darf, legt der Administrator fest.',
			d_geteilt: 'Geteilte Agenten lesen nur. Ändern kann ihn nur, wer ihn erstellt hat.', d_vorgefertigt: 'Vom Administrator für alle eingerichtet.',
			recht_titel: '{a} bittet um ein Recht', recht_gespraech: 'Für dieses Gespräch', recht_immer: 'Immer', recht_nein: 'Nein',
			aend_titel: 'Änderung an {d}', aend_oeffnen: 'Datei öffnen', aend_hinweis: 'Noch nicht gespeichert. Erst „Übernehmen“ ändert die Datei.',
			aend_zahlen: 'Zeilen: +{p} / −{m}', aend_gekuerzt: 'Die Vorschau ist gekürzt.', aend_zeile: 'ab Zeile {z}', aend_mal: '{z}-mal',
			aend_vorher: 'Vorher', aend_nachher: 'Nachher', uebernehmen: 'Übernehmen', verwerfen: 'Verwerfen', rueckgaengig: 'Rückgängig',
			st_erlaubt_gespraech: 'Erlaubt für dieses Gespräch', st_erlaubt_immer: 'Dauerhaft erlaubt', st_abgelehnt: 'Abgelehnt', st_veraltet: 'Nicht mehr gültig',
			st_abgelaufen: 'Abgelaufen (nach 24 Stunden)', st_uebernommen: 'Übernommen', st_rueckgaengig: 'Rückgängig gemacht', st_verworfen: 'Verworfen',
			st_veraltet_aend: 'Nicht übernommen: Die Datei wurde inzwischen geändert.', f_entschieden: 'Darüber wurde schon entschieden.',
			f_rueck: 'Rückgängig ging nicht: Die Datei wurde danach noch einmal geändert.', f_nicht_erlaubt: 'Dieses Recht kann hier nicht mehr vergeben werden.',
			f_anfrage: 'Das ging nicht. Bitte gleich noch einmal versuchen.',
			spur_datei_aendern: 'Änderung vorgeschlagen', spur_recht_anfragen: 'Recht angefragt', spur_web_suchen: 'im Internet gesucht', spur_seite_lesen: 'Webseite gelesen' },
		en: { einstellungen: 'Settings', details: 'What may this agent do?', darf: 'May', darf_nichts: 'Only works with what is in the conversation.',
			internet: 'Internet', seiten: 'Allowed sites', mit_sprechen: 'Talk to {a}', d_assistent: 'The general helper of this cloud. The administrator decides what it may do.',
			d_geteilt: 'Shared agents only read. Only the person who created it can change it.', d_vorgefertigt: 'Set up for everyone by the administrator.',
			recht_titel: '{a} asks for a permission', recht_gespraech: 'For this conversation', recht_immer: 'Always', recht_nein: 'No',
			aend_titel: 'Change to {d}', aend_oeffnen: 'Open file', aend_hinweis: 'Not saved yet. Only “Apply” changes the file.',
			aend_zahlen: 'Lines: +{p} / −{m}', aend_gekuerzt: 'The preview is shortened.', aend_zeile: 'from line {z}', aend_mal: '{z} times',
			aend_vorher: 'Before', aend_nachher: 'After', uebernehmen: 'Apply', verwerfen: 'Discard', rueckgaengig: 'Undo',
			st_erlaubt_gespraech: 'Allowed for this conversation', st_erlaubt_immer: 'Allowed permanently', st_abgelehnt: 'Declined', st_veraltet: 'No longer valid',
			st_abgelaufen: 'Expired (after 24 hours)', st_uebernommen: 'Applied', st_rueckgaengig: 'Undone', st_verworfen: 'Discarded',
			st_veraltet_aend: 'Not applied: the file has changed in the meantime.', f_entschieden: 'This has already been decided.',
			f_rueck: 'Undo failed: the file was changed again afterwards.', f_nicht_erlaubt: 'This permission can no longer be granted here.',
			f_anfrage: 'That did not work. Please try again in a moment.',
			spur_datei_aendern: 'proposed a change', spur_recht_anfragen: 'asked for a permission', spur_web_suchen: 'searched the web', spur_seite_lesen: 'read a web page' },
		es: { einstellungen: 'Ajustes', details: '¿Qué puede hacer este agente?', darf: 'Puede', darf_nichts: 'Solo trabaja con lo que hay en la conversación.',
			internet: 'Internet', seiten: 'Sitios permitidos', mit_sprechen: 'Hablar con {a}', d_assistent: 'El ayudante general de esta nube. El administrador decide qué puede hacer.',
			d_geteilt: 'Los agentes compartidos solo leen. Solo quien lo creó puede cambiarlo.', d_vorgefertigt: 'Configurado para todos por el administrador.',
			recht_titel: '{a} pide un permiso', recht_gespraech: 'Para esta conversación', recht_immer: 'Siempre', recht_nein: 'No',
			aend_titel: 'Cambio en {d}', aend_oeffnen: 'Abrir archivo', aend_hinweis: 'Aún no guardado. Solo «Aplicar» cambia el archivo.',
			aend_zahlen: 'Líneas: +{p} / −{m}', aend_gekuerzt: 'La vista previa está acortada.', aend_zeile: 'desde la línea {z}', aend_mal: '{z} veces',
			aend_vorher: 'Antes', aend_nachher: 'Después', uebernehmen: 'Aplicar', verwerfen: 'Descartar', rueckgaengig: 'Deshacer',
			st_erlaubt_gespraech: 'Permitido para esta conversación', st_erlaubt_immer: 'Permitido siempre', st_abgelehnt: 'Rechazado', st_veraltet: 'Ya no es válido',
			st_abgelaufen: 'Caducado (tras 24 horas)', st_uebernommen: 'Aplicado', st_rueckgaengig: 'Deshecho', st_verworfen: 'Descartado',
			st_veraltet_aend: 'No aplicado: el archivo ha cambiado mientras tanto.', f_entschieden: 'Esto ya se decidió.',
			f_rueck: 'No se pudo deshacer: el archivo se cambió otra vez después.', f_nicht_erlaubt: 'Este permiso ya no se puede conceder aquí.',
			f_anfrage: 'No funcionó. Vuelve a intentarlo en un momento.',
			spur_datei_aendern: 'propuso un cambio', spur_recht_anfragen: 'pidió un permiso', spur_web_suchen: 'buscó en internet', spur_seite_lesen: 'leyó una página web' },
		fr: { einstellungen: 'Paramètres', details: 'Que peut faire cet agent ?', darf: 'Peut', darf_nichts: 'Travaille seulement avec ce qui est dans la conversation.',
			internet: 'Internet', seiten: 'Sites autorisés', mit_sprechen: 'Parler avec {a}', d_assistent: "L'aide générale de ce cloud. L'administrateur décide de ce qu'il peut faire.",
			d_geteilt: "Les agents partagés lisent seulement. Seule la personne qui l'a créé peut le modifier.", d_vorgefertigt: "Configuré pour tous par l'administrateur.",
			recht_titel: '{a} demande une autorisation', recht_gespraech: 'Pour cette conversation', recht_immer: 'Toujours', recht_nein: 'Non',
			aend_titel: 'Modification de {d}', aend_oeffnen: 'Ouvrir le fichier', aend_hinweis: "Pas encore enregistré. Seul « Appliquer » modifie le fichier.",
			aend_zahlen: 'Lignes : +{p} / −{m}', aend_gekuerzt: "L'aperçu est raccourci.", aend_zeile: 'à partir de la ligne {z}', aend_mal: '{z} fois',
			aend_vorher: 'Avant', aend_nachher: 'Après', uebernehmen: 'Appliquer', verwerfen: 'Rejeter', rueckgaengig: 'Annuler',
			st_erlaubt_gespraech: 'Autorisé pour cette conversation', st_erlaubt_immer: 'Autorisé durablement', st_abgelehnt: 'Refusé', st_veraltet: "N'est plus valable",
			st_abgelaufen: 'Expiré (après 24 heures)', st_uebernommen: 'Appliqué', st_rueckgaengig: 'Annulé', st_verworfen: 'Rejeté',
			st_veraltet_aend: 'Non appliqué : le fichier a changé entre-temps.', f_entschieden: 'Cela a déjà été décidé.',
			f_rueck: "L'annulation a échoué : le fichier a encore été modifié ensuite.", f_nicht_erlaubt: 'Cette autorisation ne peut plus être accordée ici.',
			f_anfrage: "Cela n'a pas marché. Réessaie dans un instant.",
			spur_datei_aendern: 'a proposé une modification', spur_recht_anfragen: 'a demandé une autorisation', spur_web_suchen: 'a cherché sur internet', spur_seite_lesen: 'a lu une page web' }
	};
	Object.keys(TEXTE_ANFRAGEN).forEach(function (l) { Object.keys(TEXTE_ANFRAGEN[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_ANFRAGEN[l][k]; }); });
	// Neu in 0.11.0: wiederkehrende Aufgaben (Karte, Zeile im Gespräch, Eintrag in der Liste)
	var TEXTE_AUFGABEN = {
		de: { aufgaben_eintrag: 'Wiederkehrende Aufgaben', aufgabe_tag: 'Wiederkehrende Aufgabe', ka_titel: '{a} schlägt eine wiederkehrende Aufgabe vor',
			ka_anlegen: 'Aufgabe anlegen', ka_nein: 'Nein danke', st_angelegt: 'Angelegt. Die Ergebnisse kommen in ein eigenes Gespräch.', ka_ansehen: 'Aufgaben ansehen',
			f_grenze: 'Mehr Aufgaben gehen nicht. Lösche zuerst eine unter „Wiederkehrende Aufgaben“.', f_aus: 'Wiederkehrende Aufgaben sind ausgeschaltet.',
			f_agent: 'Diesen Agenten gibt es nicht mehr.', spur_aufgabe_vorschlagen: 'Aufgabe vorgeschlagen', neues_ergebnis: 'Neues Ergebnis',
			mehr: 'Ganzen Text zeigen', weniger: 'Weniger zeigen' },
		en: { aufgaben_eintrag: 'Recurring tasks', aufgabe_tag: 'Recurring task', ka_titel: '{a} suggests a recurring task',
			ka_anlegen: 'Create task', ka_nein: 'No thanks', st_angelegt: 'Created. The results go into a conversation of their own.', ka_ansehen: 'View tasks',
			f_grenze: 'No more tasks possible. Delete one under “Recurring tasks” first.', f_aus: 'Recurring tasks are switched off.',
			f_agent: 'This agent no longer exists.', spur_aufgabe_vorschlagen: 'suggested a task', neues_ergebnis: 'New result',
			mehr: 'Show full text', weniger: 'Show less' },
		es: { aufgaben_eintrag: 'Tareas periódicas', aufgabe_tag: 'Tarea periódica', ka_titel: '{a} propone una tarea periódica',
			ka_anlegen: 'Crear tarea', ka_nein: 'No, gracias', st_angelegt: 'Creada. Los resultados van a una conversación propia.', ka_ansehen: 'Ver tareas',
			f_grenze: 'No caben más tareas. Elimina primero una en «Tareas periódicas».', f_aus: 'Las tareas periódicas están desactivadas.',
			f_agent: 'Este agente ya no existe.', spur_aufgabe_vorschlagen: 'propuso una tarea', neues_ergebnis: 'Resultado nuevo',
			mehr: 'Ver todo el texto', weniger: 'Ver menos' },
		fr: { aufgaben_eintrag: 'Tâches récurrentes', aufgabe_tag: 'Tâche récurrente', ka_titel: '{a} propose une tâche récurrente',
			ka_anlegen: 'Créer la tâche', ka_nein: 'Non merci', st_angelegt: 'Créée. Les résultats vont dans une conversation à part.', ka_ansehen: 'Voir les tâches',
			f_grenze: "Plus de tâche possible. Supprime-en d'abord une sous « Tâches récurrentes ».", f_aus: 'Les tâches récurrentes sont désactivées.',
			f_agent: "Cet agent n'existe plus.", spur_aufgabe_vorschlagen: 'a proposé une tâche', neues_ergebnis: 'Nouveau résultat',
			mehr: 'Voir tout le texte', weniger: 'Voir moins' }
	};
	Object.keys(TEXTE_AUFGABEN).forEach(function (l) { Object.keys(TEXTE_AUFGABEN[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_AUFGABEN[l][k]; }); });
	// Neu in 0.12.0: Schalter „Zugriff auf meine Dokumente“ in der Auswahl der Agenten (Vorgabe an)
	var TEXTE_DOKUMENTE = {
		de: { dok_titel: 'Zugriff auf meine Dokumente', dok_an: 'Agenten dürfen deine Dateien lesen und Änderungen vorschlagen. Jede Änderung bestätigst du.',
			dok_aus: 'Kein Agent liest oder ändert deine Dateien.', dok_fehler: 'Das ging nicht. Bitte gleich noch einmal versuchen.' },
		en: { dok_titel: 'Access to my documents', dok_an: 'Agents may read your files and suggest changes. You confirm every change.',
			dok_aus: 'No agent reads or changes your files.', dok_fehler: 'That did not work. Please try again in a moment.' },
		es: { dok_titel: 'Acceso a mis documentos', dok_an: 'Los agentes pueden leer tus archivos y proponer cambios. Tú confirmas cada cambio.',
			dok_aus: 'Ningún agente lee ni cambia tus archivos.', dok_fehler: 'No funcionó. Vuelve a intentarlo en un momento.' },
		fr: { dok_titel: 'Accès à mes documents', dok_an: 'Les agents peuvent lire tes fichiers et proposer des modifications. Tu confirmes chaque modification.',
			dok_aus: 'Aucun agent ne lit ni ne modifie tes fichiers.', dok_fehler: "Cela n'a pas marché. Réessaie dans un instant." }
	};
	Object.keys(TEXTE_DOKUMENTE).forEach(function (l) { Object.keys(TEXTE_DOKUMENTE[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_DOKUMENTE[l][k]; }); });
	// Heißt der Assistent nur so (Vorgabe der Mandanten), braucht der Satz einen Artikel („Schreib dem Assistenten …“); ein Name bleibt
	var TEXTE_ROLLE = {
		de: { schreib: 'Schreib dem Assistenten …', denkt: 'Der Assistent denkt nach …', arbeitet: 'Der Assistent arbeitet daran … das kann eine Weile dauern' },
		en: { schreib: 'Message the assistant …', denkt: 'The assistant is thinking …', arbeitet: 'The assistant is working on it … this may take a while' },
		es: { schreib: 'Escribe al asistente …', denkt: 'El asistente está pensando …', arbeitet: 'El asistente está en ello … puede tardar un poco' },
		fr: { schreib: "Écris à l'assistant …", denkt: "L'assistant réfléchit …", arbeitet: "L'assistant s'en occupe … cela peut prendre un moment" }
	};
	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	var ROLLE = /^(assistent|assistant|asistente)$/i.test(NAME);
	// Ist der Name nur die Rolle, steht er in der Sprache des Kontos (0.12.0: eine Spanierin sah „Assistent“)
	if (ROLLE) { NAME = (TEXTE[SPRACHE] || TEXTE.de).chat; }
	function t(k) {
		var rolle = ROLLE && (TEXTE_ROLLE[SPRACHE] || TEXTE_ROLLE.de)[k];
		if (rolle) { return rolle; }
		var tab = TEXTE[SPRACHE] || TEXTE.de;
		return String(tab[k] !== undefined ? tab[k] : TEXTE.de[k]).replace(/\{n\}/g, NAME);
	}
	// Text für einen bestimmten Agenten: der Assistent wie bisher (mit Artikel, wenn er nur „Assistent“ heißt), andere mit ihrem Namen
	function tA(k, a) {
		if (!a || a.id === 0) { return t(k); }
		var tab = TEXTE[SPRACHE] || TEXTE.de;
		if (k === 'schreib') { k = 'schreib_agent'; }
		return String(tab[k] !== undefined ? tab[k] : TEXTE.de[k]).replace(/\{n\}/g, a.name);
	}

	// Echte Feder als CSS-Kurve (wie in apps.js); auf alten Browsern eine weiche Kurve
	var LINEAR_OK = !!(window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)'));
	function feder(zeta, sekunden) {
		if (!LINEAR_OK) { return 'cubic-bezier(0.22, 1, 0.36, 1)'; }
		var w0 = 4 / (zeta * sekunden), wd = w0 * Math.sqrt(1 - zeta * zeta), punkte = [], n = 40;
		for (var i = 0; i <= n; i++) {
			var s = sekunden * i / n;
			punkte.push(i === 0 ? 0 : (i === n ? 1 : Math.round((1 - Math.exp(-zeta * w0 * s) * (Math.cos(wd * s) + (zeta * w0 / wd) * Math.sin(wd * s))) * 1000) / 1000));
		}
		return 'linear(' + punkte.join(', ') + ')';
	}

	// ---------- Hilfen ----------
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}
	function webroot() { return (window.OC && OC.webroot) || ''; }
	function token() { return (window.OC && OC.requestToken) || document.head.getAttribute('data-requesttoken') || ''; }
	function api(methode, pfad, daten) {
		var opt = { method: methode, credentials: 'same-origin', headers: { 'OCS-APIRequest': 'true', 'requesttoken': token(), 'Accept': 'application/json' } };
		if (daten !== undefined && methode !== 'GET') { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(daten); }
		return fetch(webroot() + '/apps/heimstart' + pfad, opt).then(function (r) {
			return r.text().then(function (txt) {
				var j = null;
				try { j = JSON.parse(txt); } catch (e) { /* kein JSON (Fehlerseite eines Vermittlers) */ }
				return { status: r.status, daten: j };
			});
		});
	}
	function spei(schluessel, wert) { try { if (wert === null) { sessionStorage.removeItem(schluessel); } else { sessionStorage.setItem(schluessel, wert); } } catch (e) { /* ohne */ } }
	function lies(schluessel) { try { return sessionStorage.getItem(schluessel); } catch (e) { return null; } }
	function svg(pfad, gross) {
		var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		s.setAttribute('viewBox', '0 0 24 24');
		s.setAttribute('width', gross ? '24' : '20');
		s.setAttribute('height', gross ? '24' : '20');
		s.setAttribute('aria-hidden', 'true');
		var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		p.setAttribute('fill', 'currentColor');
		p.setAttribute('fill-rule', 'evenodd');
		p.setAttribute('d', pfad);
		s.appendChild(p);
		return s;
	}
	var PFADE = {
		// Sprechblase mit Funken (als Aussparung)
		chat: 'M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-6.2l-4.3 3.4a.8.8 0 0 1-1.3-.6V18H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm7 3.2l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z',
		plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z',
		zu: 'M6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5z',
		liste: 'M4 6h16v2H4V6zm0 5h16v2H4v-2zm0 5h10v2H4v-2z',
		zurueck: 'M14.5 5l-7 7 7 7 1.4-1.4L10.3 12l5.6-5.6L14.5 5z',
		archiv: 'M3 4h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm2 5v10h14V9H5zm4 2h6v2H9v-2z',
		loeschen: 'M9 3h6l1 1h4v2H4V4h4l1-1zM6 8h12l-1 12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8zm4 2v9h1.6v-9H10zm3.4 0v9H15v-9h-1.6z',
		hoch: 'M12 4l7 7-1.4 1.4-4.6-4.6V20h-2V7.8l-4.6 4.6L5 11l7-7z',
		datei: 'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V8h4.5L13 3.5z',
		kopieren: 'M9 3h10a2 2 0 0 1 2 2v12h-2V5H9V3zM5 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z',
		stift: 'M4 17.2V20h2.8l8.3-8.3-2.8-2.8L4 17.2zM19.7 7.1a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0l-1.3 1.3 2.8 2.8 1.3-1.3z',
		runter: 'M7 9.5l5 5 5-5-1.4-1.4L12 11.7 8.4 8.1 7 9.5z',
		haken: 'M9.5 16.2L5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7l-9.2 9.2z',
		info: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1 7h2v6h-2v-6zm0-4h2v2h-2V7z',
		abspielen: 'M8 5.1v13.8a.8.8 0 0 0 1.2.7l10.5-6.9a.8.8 0 0 0 0-1.4L9.2 4.4A.8.8 0 0 0 8 5.1z',
		pause: 'M7 5h3.5v14H7V5zm6.5 0H17v14h-3.5V5z',
		weiter: 'M12 4a8 8 0 1 1-7.4 5H7a6 6 0 1 0 5-3v2.5L8 5l4-3.5V4z',
		uhr: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1 3h2v4.6l3.2 3.2-1.4 1.4L11 12.4V7z',
		zahnrad: 'M10.3 2h3.4l.5 2.6 1.6.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.6 2.4.5v3.4l-2.6.5-.7 1.6 1.5 2.2-2.4 2.4-2.2-1.5-1.6.7-.5 2.6h-3.4l-.5-2.6-1.6-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.6L2 13.7v-3.4l2.6-.5.7-1.6-1.5-2.2 2.4-2.4 2.2 1.5 1.6-.7.3-2.4zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'
	};

	// ---------- Kleines, sicheres Markdown (wie kichat.js: erst alles maskieren, dann wenige Regeln) ----------
	function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
	function inline(s) {
		s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
		s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
		s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
		s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
		return s;
	}
	function markdown(text) {
		var teile = String(text || '').split(/```/), html = '';
		teile.forEach(function (teil, i) {
			if (i % 2 === 1) { html += '<pre><code>' + esc(teil.replace(/^[^\n]*\n/, '')) + '</code></pre>'; return; }
			var zeilen = esc(teil).split('\n'), liste = null, absatz = [];
			function absatzZu() { if (absatz.length) { html += '<p>' + inline(absatz.join('<br>')) + '</p>'; absatz = []; } }
			function listeZu() { if (liste) { html += '</' + liste + '>'; liste = null; } }
			// Tabellen (| a | b | mit Trennzeile |---|): Agenten antworten gern so
			var IST_ZEILE = /^\s*\|.*\|\s*$/, IST_TRENNER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
			function zellen(z) { return z.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return inline(c.trim()); }); }
			var tabelle = null;
			function tabelleZu() {
				if (!tabelle) { return; }
				html += '<div class="hs-chat-tabelle"><table><thead><tr>' + tabelle.kopf.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>'
					+ tabelle.zeilen.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
				tabelle = null;
			}
			zeilen.forEach(function (z, i) {
				var m;
				if (tabelle) {
					if (tabelle.trenner && IST_TRENNER.test(z)) { tabelle.trenner = false; return; }
					if (IST_ZEILE.test(z)) { tabelle.zeilen.push(zellen(z)); return; }
					tabelleZu();
				}
				if (IST_ZEILE.test(z) && i + 1 < zeilen.length && IST_TRENNER.test(zeilen[i + 1]) && /\|/.test(zeilen[i + 1])) {
					absatzZu(); listeZu();
					tabelle = { kopf: zellen(z), zeilen: [], trenner: true };
					return;
				}
				if ((m = /^\s*[-*•]\s+(.*)$/.exec(z))) { absatzZu(); if (liste !== 'ul') { listeZu(); html += '<ul>'; liste = 'ul'; } html += '<li>' + inline(m[1]) + '</li>'; }
				// Nummerierte Punkte mit Leerzeilen dazwischen (Berichte): die neue Liste zählt mit der Nummer des Punkts weiter, nicht wieder ab 1
				else if ((m = /^\s*(\d+)[.)]\s+(.*)$/.exec(z))) { absatzZu(); if (liste !== 'ol') { listeZu(); var nr = parseInt(m[1], 10); html += nr > 1 ? '<ol start="' + nr + '">' : '<ol>'; liste = 'ol'; } html += '<li>' + inline(m[2]) + '</li>'; }
				else if ((m = /^\s*#{1,6}\s+(.*)$/.exec(z))) { absatzZu(); listeZu(); html += '<p class="hs-chat-ueberschrift">' + inline(m[1]) + '</p>'; }
				else if (/^\s*$/.test(z)) { absatzZu(); listeZu(); }
				else { listeZu(); absatz.push(z); }
			});
			tabelleZu(); absatzZu(); listeZu();
		});
		return html;
	}

	function vor(sekunden) {
		var jetzt = Math.floor(Date.now() / 1000), d = Math.max(0, jetzt - sekunden);
		if (d < 60) { return t('jetzt'); }
		try {
			var f = new Intl.RelativeTimeFormat(SPRACHE, { numeric: 'auto' });
			if (d < 3600) { return f.format(-Math.floor(d / 60), 'minute'); }
			if (d < 86400) { return f.format(-Math.floor(d / 3600), 'hour'); }
			return f.format(-Math.floor(d / 86400), 'day');
		} catch (e) { return Math.floor(d / 86400) + ' d'; }
	}

	// ---------- Zustand ----------
	var verlaufKnopfEl = null, wurzel = null, knopf = null, kopfTitel = null, verlaufBox = null, listeBox = null, kontextBox = null, eingabe = null, sendeKnopf = null, archivKnopf = null, zurueckKnopf = null, formular = null;
	var leiste = null, agentKnopf = null, agentenBox = null, editorBox = null, detailsBox = null, atBox = null, aufgabenBox = null, aufgabeBox = null;
	// Wiederkehrende Aufgaben (0.11.0): Liste vom Server, welche gerade im Formular ist, wohin „Zurück“ aus der Liste führt
	var AU = { liste: [], max: 0, geladen: false, bearbeitet: null, zurueck: 'liste' };
	var ungelesen = ZUSTAND.ungelesen || 0;
	var detailsAgent = null;                                  // Agent in der Ansicht „Was darf dieser Agent?“
	var kartenMeldung = {};                                   // Anfrage-ID -> Fehlermeldung auf der Karte
	var offen = false, ansicht = 'chat';
	var aktuell = { id: null, titel: '', nachrichten: [], agent: null };   // das gezeigte Gespräch (id null: neu, noch nicht angelegt)
	// Agenten (GET /agenten): Liste, Vorgabe, was das Konto darf. gewaehlt: Agent für das nächste neue Gespräch
	var AG = { geladen: false, laedt: null, liste: [], standard: null, darfAnlegen: false, darfTeilen: false, werkzeuge: [], gruppen: [], ordner: '', admin: false, internet: 'aus', suche: false, aufgaben: 0,
		dokumente: ZUSTAND.dokumente !== false };
	// Seit 0.13.0 (Matthias: „nur optional ein Agent ausgewählt …, ansonsten hat man den Standard-Assistent“): Die Wahl gilt nur für das
	// nächste neue Gespräch und wird nicht mehr gemerkt. Jedes neue Gespräch beginnt mit dem Assistenten (AG.standard).
	var gewaehlt = null;
	spei('hsChatAgent', null);
	var bearbeitet = null;                                    // Agent im Formular (null: neu)
	var alleChats = [];
	var wartet = false;                                       // eine Antwort ist unterwegs
	var abfrage = null;                                       // Zeitgeber der Abfrage, solange eine Antwort aussteht
	var datei = null;                                         // die offene Datei { id, name, pfad } oder null
	var dateiId = 0, kontextAus = !AG.dokumente;                     // gemeldete Datei-ID aus der Adresse; Kontext vom Nutzer abgeschaltet
	var dateiInfos = {};                                      // id -> Angaben (Zwischenspeicher)

	// ---------- Kopfleiste: das Symbol ersetzt die Glocke ----------
	function kopfEinhaengen() {
		if (document.getElementById('hs-chat-knopf')) { return true; }
		var ende = document.querySelector('#header .header-end, header .header-end');
		if (!ende) { return false; }
		var box = el('div', 'header-menu hs-chat-knopfbox');
		box.id = 'hs-chat-knopf';
		knopf = el('button', 'hs-chat-knopf');
		knopf.type = 'button';
		knopf.setAttribute('aria-label', t('chat'));
		knopf.setAttribute('title', t('chat'));
		knopf.setAttribute('aria-expanded', 'false');
		knopf.appendChild(svg(PFADE.chat, true));
		knopf.appendChild(el('span', 'hs-chat-punkt'));
		knopf.addEventListener('click', function () { umschalten(); });
		box.appendChild(knopf);
		var glocke = ende.querySelector('#notifications');
		ende.insertBefore(box, glocke || ende.firstChild);
		document.body.classList.add('hs-chat-ersetzt');   // blendet die Glocke aus (chat.css)
		ungelesenZeigen(ungelesen);
		return true;
	}
	// Punkt am Chat-Symbol: Gespräche mit neuen Ergebnissen wiederkehrender Aufgaben (0.11.0)
	function ungelesenZeigen(n) {
		ungelesen = n || 0;
		if (!knopf) { return; }
		knopf.classList.toggle('hat-neues', ungelesen > 0);
		knopf.setAttribute('aria-label', ungelesen > 0 ? t('chat') + ' (' + t('neues_ergebnis') + ')' : t('chat'));
	}

	// ---------- Fenster ----------
	function bauen() {
		if (wurzel) { return; }
		wurzel = el('aside', 'hs-chat');
		wurzel.id = 'hs-chat';
		wurzel.setAttribute('aria-label', t('chat'));
		wurzel.setAttribute('aria-hidden', 'true');
		wurzel.style.setProperty('--hs-chat-feder', feder(0.82, 0.5));

		var kopf = el('header', 'hs-chat-kopf');
		zurueckKnopf = ikon('zurueck', t('zurueck'), function () { ansichtWechseln(zurueckZiel()); });
		zurueckKnopf.hidden = true;
		var verlaufKnopf = ikon('liste', t('verlauf'), function () { listeOeffnen(); });
		verlaufKnopf.classList.add('hs-chat-verlaufknopf');
		verlaufKnopfEl = verlaufKnopf;
		kopfTitel = el('div', 'hs-chat-titel', t('neu_titel'));
		archivKnopf = ikon('archiv', t('archivieren'), function () { aktuellesArchivieren(); });
		archivKnopf.hidden = true;
		var neuKnopf = ikon('plus', t('neu'), function () { neuesGespraech(); });
		var zuKnopf = ikon('zu', t('zu'), function () { oeffnen(false); });
		[zurueckKnopf, verlaufKnopf, kopfTitel, archivKnopf, neuKnopf, zuKnopf].forEach(function (k) { kopf.appendChild(k); });
		wurzel.appendChild(kopf);

		// Leiste unter dem Kopf: mit wem man spricht (Auswahl), daneben der Kontext (offene Datei)
		leiste = el('div', 'hs-chat-leiste');
		agentKnopf = el('button', 'hs-chat-agentwahl');
		agentKnopf.type = 'button';
		agentKnopf.addEventListener('click', function () { agentenOeffnen(); });
		leiste.appendChild(agentKnopf);
		kontextBox = el('div', 'hs-chat-kontext');
		kontextBox.hidden = true;
		leiste.appendChild(kontextBox);
		wurzel.appendChild(leiste);

		verlaufBox = el('div', 'hs-chat-verlauf');
		verlaufBox.setAttribute('role', 'log');
		verlaufBox.setAttribute('aria-live', 'polite');
		wurzel.appendChild(verlaufBox);

		listeBox = el('div', 'hs-chat-liste');
		listeBox.hidden = true;
		wurzel.appendChild(listeBox);
		agentenBox = el('div', 'hs-chat-liste hs-chat-agenten');
		agentenBox.hidden = true;
		wurzel.appendChild(agentenBox);
		editorBox = el('div', 'hs-chat-liste hs-chat-editor');
		editorBox.hidden = true;
		wurzel.appendChild(editorBox);
		detailsBox = el('div', 'hs-chat-liste hs-chat-details');
		detailsBox.hidden = true;
		wurzel.appendChild(detailsBox);
		aufgabenBox = el('div', 'hs-chat-liste hs-chat-aufgaben');
		aufgabenBox.hidden = true;
		wurzel.appendChild(aufgabenBox);
		aufgabeBox = el('div', 'hs-chat-liste hs-chat-editor hs-chat-aufgabe');
		aufgabeBox.hidden = true;
		wurzel.appendChild(aufgabeBox);

		formular = el('form', 'hs-chat-eingabe');
		eingabe = el('textarea');
		eingabe.rows = 1;
		eingabe.placeholder = t('schreib');
		eingabe.setAttribute('aria-label', t('schreib'));
		eingabe.maxLength = 8000;
		sendeKnopf = el('button', 'hs-chat-senden');
		sendeKnopf.type = 'submit';
		sendeKnopf.disabled = true;
		sendeKnopf.setAttribute('aria-label', t('senden'));
		sendeKnopf.appendChild(svg(PFADE.hoch, true));
		atBox = el('div', 'hs-chat-at');
		atBox.hidden = true;
		atBox.setAttribute('role', 'listbox');
		atBox.setAttribute('aria-label', t('at_liste'));
		formular.appendChild(atBox);
		formular.appendChild(eingabe);
		formular.appendChild(sendeKnopf);
		wurzel.appendChild(formular);

		eingabe.addEventListener('input', function () { wachsen(); sendeKnopf.disabled = wartet || !eingabe.value.trim(); atPruefen(); });
		eingabe.addEventListener('click', atPruefen);
		eingabe.addEventListener('blur', function () { setTimeout(atZu, 150); });
		eingabe.addEventListener('keydown', function (e) {
			if (atOffen() && atTaste(e)) { return; }
			if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); formular.requestSubmit(); }
		});
		formular.addEventListener('submit', function (e) {
			e.preventDefault();
			var text = eingabe.value.trim();
			if (text && !wartet) { eingabe.value = ''; wachsen(); sendeKnopf.disabled = true; senden(text); }
		});
		wurzel.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape') { return; }
			e.stopPropagation();
			if (atOffen()) { atZu(); return; }
			if (document.querySelector('.hs-erk') && window.HeimstartErklaerung) { window.HeimstartErklaerung.schliessen(true); return; }
			if (ansicht !== 'chat') { ansichtWechseln(zurueckZiel()); return; }
			oeffnen(false);
		});
		document.body.appendChild(wurzel);
	}
	// Editor und Details hängen unter der Auswahl der Agenten, das Formular einer Aufgabe unter der Liste der Aufgaben: „Zurück“ führt dorthin
	function zurueckZiel() {
		if (ansicht === 'editor' || ansicht === 'details') { return 'agenten'; }
		if (ansicht === 'aufgabe') { return 'aufgaben'; }
		if (ansicht === 'aufgaben') { return AU.zurueck; }
		return 'chat';
	}
	function ikon(name, titel, tat) {
		var b = el('button', 'hs-chat-ikon');
		b.type = 'button';
		b.setAttribute('aria-label', titel);
		b.setAttribute('title', titel);
		b.appendChild(svg(PFADE[name]));
		b.addEventListener('click', tat);
		return b;
	}
	function wachsen() {
		eingabe.style.height = 'auto';
		eingabe.style.height = Math.min(eingabe.scrollHeight, 140) + 'px';
	}

	function umschalten() { oeffnen(!offen); }
	function oeffnen(an, still) {
		if (an === offen) { return; }
		bauen();
		offen = an;
		wurzel.classList.toggle('hs-chat-offen', an);
		wurzel.setAttribute('aria-hidden', an ? 'false' : 'true');
		if (still) { wurzel.classList.add('hs-chat-still'); void wurzel.offsetWidth; wurzel.classList.remove('hs-chat-still'); }
		if (knopf) { knopf.classList.toggle('ist-offen', an); knopf.setAttribute('aria-expanded', an ? 'true' : 'false'); }
		spei('hsChatOffen', an ? '1' : null);
		if (an) {
			agentenLaden();
			kontextPruefen();
			if (!aktuell.nachrichten.length && aktuell.id === null) { wiederherstellen(); }
			zeichneAlles();
			if (!still) { setTimeout(function () { eingabe.focus({ preventScroll: true }); }, 260); }
			abfrageUhr();
		} else {
			if (knopf) { knopf.focus({ preventScroll: true }); }
		}
	}

	// Nach einem Seitenwechsel dort weitermachen, wo man war (die Seite lädt neu, das Fenster ist ein Teil der Seite)
	function wiederherstellen() {
		var id = parseInt(lies('hsChatId') || '', 10);
		if (!id) { return; }
		holen(id);
	}

	function holen(id) {
		return api('GET', '/chat/' + id).then(function (r) {
			if (r.status !== 200 || !r.daten) { spei('hsChatId', null); return; }
			uebernehmen(r.daten);
		}).catch(function () { /* Abfrage später */ });
	}
	function uebernehmen(daten) {
		if (daten.chat) {
			aktuell = { id: daten.chat.id, titel: daten.chat.titel || '', nachrichten: daten.nachrichten || [], archiviert: !!daten.chat.archiviert, agent: daten.chat.agent,
				aufgabe: daten.chat.aufgabe || null };
			spei('hsChatId', String(daten.chat.id));
		}
		if (typeof daten.ungelesen === 'number') { ungelesenZeigen(daten.ungelesen); }
		wartet = aktuell.nachrichten.some(function (n) { return n.status === 'laeuft'; });
		zeichneAlles();
		abfrageUhr();
	}

	// ---------- Anzeige ----------
	function zeichneAlles() {
		if (!wurzel) { return; }
		kopfTitel.textContent = ansicht === 'liste' ? t('verlauf') : (ansicht === 'agenten' ? t('agenten')
			: (ansicht === 'editor' ? window.HeimstartAgentEditor.titel(!bearbeitet)
			: (ansicht === 'aufgaben' ? t('aufgaben_eintrag')
			: (ansicht === 'aufgabe' ? window.HeimstartAufgaben.text(AU.bearbeitet ? 'bearbeiten' : 'neu')
			: (ansicht === 'details' && detailsAgent ? (detailsAgent.id === 0 ? NAME : detailsAgent.name) : (aktuell.titel || t('neu_titel')))))));
		archivKnopf.hidden = ansicht !== 'chat' || !aktuell.id || !aktuell.nachrichten.length;
		zeichneAgentKnopf();
		archivKnopf.setAttribute('title', aktuell.archiviert ? t('herausholen') : t('archivieren'));
		sendeKnopf.disabled = wartet || !eingabe.value.trim();
		wurzel.classList.toggle('hs-chat-wartet', wartet);
		zeichneKontext();
		zeichneVerlauf();
		if (ansicht === 'liste') { zeichneListe(); }
		if (ansicht === 'agenten') { zeichneAgenten(); }
		if (ansicht === 'details') { zeichneDetails(); }
		if (ansicht === 'aufgaben') { zeichneAufgaben(); }
	}

	function nachrichtKnoten(n) {
		var k = el('div', 'hs-chat-nachricht ' + (n.rolle === 'user' ? 'hs-chat-user' : 'hs-chat-assistent'));
		if (n.rolle === 'user') {
			var blase = el('div', 'hs-chat-blase');
			blase.textContent = n.text;
			k.appendChild(blase);
			if (n.kontext && n.kontext.aufgabe) {
				// Der Text einer Aufgabe steht bei jedem Lauf da: eingeklappt auf drei Zeilen, ein Klick zeigt alles
				blase.classList.add('hs-chat-blase-aufgabe');
				blase.setAttribute('role', 'button');
				blase.setAttribute('tabindex', '0');
				blase.setAttribute('title', t('mehr'));
				var klappen = function () { var auf = blase.classList.toggle('ist-offen'); blase.setAttribute('title', auf ? t('weniger') : t('mehr')); };
				blase.addEventListener('click', klappen);
				blase.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); klappen(); } });
				var atag = el('div', 'hs-chat-tag');
				atag.appendChild(svg(PFADE.uhr));
				atag.appendChild(document.createTextNode(t('aufgabe_tag') + ' · ' + vor(n.zeit)));
				k.appendChild(atag);
			}
			if (n.kontext && n.kontext.name) {
				var tag = el('div', 'hs-chat-tag');
				tag.appendChild(svg(PFADE.datei));
				tag.appendChild(document.createTextNode(n.kontext.name));
				k.appendChild(tag);
			}
			return k;
		}
		var a = agentVon(n.agent === null || n.agent === undefined ? 0 : n.agent) || (n.agent ? { id: n.agent, name: '…', farbe: 'grau' } : null);
		if (mehrereAgenten() && a) {
			var wer = el('div', 'hs-chat-wer');
			wer.appendChild(window.HeimstartAgentEditor.symbol(a, 'klein'));
			wer.appendChild(el('span', 'hs-chat-wer-name', a.id === 0 ? NAME : a.name));
			k.appendChild(wer);
		}
		if (n.status === 'laeuft') {
			k.classList.add('hs-chat-denkt');
			var punkte = el('div', 'hs-chat-punkte');
			punkte.appendChild(el('span')); punkte.appendChild(el('span')); punkte.appendChild(el('span'));
			k.appendChild(punkte);
			var wie = el('div', 'hs-chat-denkt-text', (Date.now() / 1000 - (n.zeit || 0)) > 15 && n.zeit ? tA('arbeitet', a) : tA('denkt', a));
			k.appendChild(wie);
			return k;
		}
		if (n.status === 'fehler') {
			k.classList.add('hs-chat-fehler');
			k.appendChild(el('div', 'hs-chat-text', n.text || t('fehler_antwort')));
			return k;
		}
		var text = el('div', 'hs-chat-text');
		text.innerHTML = markdown(n.text);
		k.appendChild(text);
		var spur = n.kontext && n.kontext.werkzeuge;
		if (spur && spur.length) {
			var zeile = el('div', 'hs-chat-spur');
			zeile.appendChild(el('span', 'hs-chat-spur-titel', t('werkzeuge_spur') + ':'));
			spur.forEach(function (w) {
				// Beim Anfragen eines Rechts steht dessen Kennung in der Spur: als Namen zeigen
				var d = w.w === 'recht_anfragen' && w.d ? window.HeimstartAgentEditor.rechtName(w.d) : w.d;
				var eintrag = el('span', 'hs-chat-spur-eintrag' + (w.ok ? '' : ' ist-fehler'), t('spur_' + w.w) + (d ? ' ' + t('spur_zitat').replace('{d}', function () { return d; }) : '') + (w.ok ? '' : ' (' + t('spur_fehler') + ')'));
				zeile.appendChild(eintrag);
			});
			k.appendChild(zeile);
		}
		(n.anfragen || []).forEach(function (an) { k.appendChild(anfrageKarte(an, a)); });
		var kop = el('button', 'hs-chat-kopieren');
		kop.type = 'button';
		kop.setAttribute('title', t('kopieren'));
		kop.setAttribute('aria-label', t('kopieren'));
		kop.appendChild(svg(PFADE.kopieren));
		kop.addEventListener('click', function () {
			var fertig = function () { kop.classList.add('ist-kopiert'); kop.setAttribute('title', t('kopiert')); setTimeout(function () { kop.classList.remove('ist-kopiert'); kop.setAttribute('title', t('kopieren')); }, 1400); };
			if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(n.text).then(fertig, function () {}); }
		});
		k.appendChild(kop);
		return k;
	}

	var gezeigteIds = {};
	function zeichneVerlauf() {
		var unten = verlaufBox.scrollHeight - verlaufBox.scrollTop - verlaufBox.clientHeight < 80;
		verlaufBox.hidden = ansicht !== 'chat';
		verlaufBox.textContent = '';
		if (aktuell.aufgabe && window.HeimstartAufgaben) {
			var zeile = el('button', 'hs-chat-aufgabenzeile');
			zeile.type = 'button';
			zeile.appendChild(svg(PFADE.uhr));
			zeile.appendChild(el('span', '', window.HeimstartAufgaben.stand(aktuell.aufgabe)));
			zeile.addEventListener('click', function () { aufgabenOeffnen('chat'); });
			verlaufBox.appendChild(zeile);
		}
		if (!aktuell.nachrichten.length) {
			var leer = el('div', 'hs-chat-leer');
			var ag = aktuellerAgent();
			if (ag && ag.id !== 0) {
				var karte = el('div', 'hs-chat-karte');
				karte.appendChild(window.HeimstartAgentEditor.symbol(ag, 'gross'));
				karte.appendChild(el('div', 'hs-chat-karte-name', ag.name));
				if (ag.beschreibung) { karte.appendChild(el('div', 'hs-chat-karte-text', ag.beschreibung)); }
				leer.appendChild(karte);
			} else {
				leer.appendChild(el('div', 'hs-chat-gruss', t('gruss')));
			}
			if (datei && !kontextAus) { leer.appendChild(el('div', 'hs-chat-sicht', t('sicht').replace('{d}', datei.name))); }
			var vorschlaege = el('div', 'hs-chat-vorschlaege');
			(datei && !kontextAus ? ['vorschlag_datei_1', 'vorschlag_datei_2'] : ['vorschlag_1', 'vorschlag_2']).forEach(function (k) {
				var b = el('button', 'hs-chat-vorschlag', t(k));
				b.type = 'button';
				b.addEventListener('click', function () { if (!wartet) { senden(t(k)); } });
				vorschlaege.appendChild(b);
			});
			if (!ag || ag.id === 0 || (datei && !kontextAus)) { leer.appendChild(vorschlaege); }
			if (AG.liste.length > 1) { leer.appendChild(el('div', 'hs-chat-at-hinweis', t('at_hinweis'))); }
			verlaufBox.appendChild(leer);
			return;
		}
		aktuell.nachrichten.forEach(function (n) {
			var k = nachrichtKnoten(n);
			if (!gezeigteIds[n.id]) { k.classList.add('hs-chat-neu'); gezeigteIds[n.id] = true; }
			verlaufBox.appendChild(k);
		});
		if (unten) { verlaufBox.scrollTop = verlaufBox.scrollHeight; }
	}

	// ---------- Kontext: die offene Datei ----------
	function dateiIdAusAdresse() {
		var p = location.pathname, m;
		if ((m = /\/apps\/(?:eurooffice|onlyoffice)\/(\d+)/.exec(p))) { return parseInt(m[1], 10); }
		if ((m = /\/apps\/(?:files|whiteboard|text)\/(?:files\/)?(\d+)(?:[/?]|$)/.exec(p))) { return parseInt(m[1], 10); }
		if ((m = /[?&]fileid=(\d+)/i.exec(location.search))) { return parseInt(m[1], 10); }
		return 0;
	}
	function kontextPruefen() {
		var id = dateiIdAusAdresse();
		if (id === dateiId) { return; }
		dateiId = id;
		// Hat die Person den Zugriff auf ihre Dokumente verboten, beginnt auch der Kontext aus (antippen schaltet ihn für diese Datei ein)
		kontextAus = !AG.dokumente;
		if (!id) { datei = null; zeichneKontext(); if (!aktuell.nachrichten.length) { zeichneVerlauf(); } return; }
		if (dateiInfos[id] !== undefined) { datei = dateiInfos[id]; zeichneKontext(); if (!aktuell.nachrichten.length) { zeichneVerlauf(); } return; }
		api('GET', '/chat/kontext?datei=' + id).then(function (r) {
			dateiInfos[id] = r.status === 200 && r.daten && r.daten.datei ? r.daten.datei : null;
			if (dateiId === id) { datei = dateiInfos[id]; zeichneKontext(); if (!aktuell.nachrichten.length) { zeichneVerlauf(); } }
		}).catch(function () { /* ohne Kontext */ });
	}
	function zeichneKontext() {
		if (!kontextBox) { return; }
		kontextBox.textContent = '';
		kontextBox.hidden = !datei;
		leisteZeigen();
		if (!datei) { return; }
		var chip = el('button', 'hs-chat-chip' + (kontextAus ? ' ist-aus' : ''));
		chip.type = 'button';
		chip.setAttribute('aria-pressed', kontextAus ? 'false' : 'true');
		chip.setAttribute('title', kontextAus ? t('kontext_aus') : t('kontext_an'));
		chip.appendChild(svg(PFADE.datei));
		chip.appendChild(el('span', 'hs-chat-chip-label', t('kontext') + ': '));
		chip.appendChild(el('span', 'hs-chat-chip-name', datei.name));
		chip.addEventListener('click', function () { kontextAus = !kontextAus; zeichneKontext(); if (!aktuell.nachrichten.length) { zeichneVerlauf(); } });
		kontextBox.appendChild(chip);
	}
	// Die Adresse ändert sich auch ohne Neuladen (Dateien-App): solange das Fenster offen ist, regelmäßig nachsehen
	setInterval(function () { if (offen) { kontextPruefen(); } }, 1500);

	// ---------- Senden ----------
	function senden(text) {
		if (wartet) { return; }
		wartet = true;
		var kontext = datei && !kontextAus ? { datei: datei.id } : null;
		var startAgent = aktuellerAgent();
		var vorbereitung = aktuell.id ? Promise.resolve(aktuell.id) : api('POST', '/chat', { agent: startAgent ? startAgent.id : null }).then(function (r) {
			if (r.status !== 200 || !r.daten || !r.daten.chat) { throw new Error('anlegen'); }
			aktuell = { id: r.daten.chat.id, titel: '', nachrichten: [], agent: r.daten.chat.agent };
			spei('hsChatId', String(aktuell.id));
			return aktuell.id;
		});
		var jetzt = Math.floor(Date.now() / 1000);
		vorbereitung.then(function (id) {
			aktuell.nachrichten.push({ id: -1, rolle: 'user', text: text, status: 'fertig', kontext: kontext ? { datei: datei.id, name: datei.name } : null, zeit: jetzt });
			var antworter = erwaehnungen(text);
			if (!antworter.length) { var ak = aktuellerAgent(); antworter = ak ? [ak.id] : [0]; }
			antworter.forEach(function (aid, i) { aktuell.nachrichten.push({ id: -2 - i, rolle: 'assistant', text: '', status: 'laeuft', kontext: null, zeit: jetzt, agent: aid }); });
			aktuell.agent = antworter[antworter.length - 1];
			if (!aktuell.titel) { aktuell.titel = text.length > 48 ? text.slice(0, 48) + ' …' : text; }
			zeichneAlles();
			return api('POST', '/chat/' + id + '/senden', { text: text, kontext: kontext }).then(function (r) {
				if (r.status === 200 && r.daten && r.daten.chat) { uebernehmen(r.daten); return; }
				var code = r.daten && r.daten.fehler;
				if (r.status === 409) { fehlerZeigen(t('laeuft')); abfrageStart(id); return; }
				// Vermittler gaben auf (502, 504) oder keine JSON-Antwort: Der Server arbeitet vermutlich weiter, nachsehen
				if (!code && r.status >= 500) { abfrageStart(id); return; }
				fehlerZeigen(code === 'nicht_eingerichtet' ? t('nicht_eingerichtet') : (code === 'zu_lang' ? t('zu_lang') : t('fehler_senden')));
				holen(id);
			}, function () { abfrageStart(id); });
		}).catch(function () {
			wartet = false;
			fehlerZeigen(t('fehler_senden'));
			zeichneAlles();
		});
	}
	function fehlerZeigen(text) {
		var erster = true;
		aktuell.nachrichten.forEach(function (m) {
			if (m.id < -1 && m.rolle === 'assistant' && m.status === 'laeuft') { m.status = 'fehler'; m.text = erster ? text : ''; erster = false; }
		});
		wartet = false;
		zeichneAlles();
	}

	// Ausstehende Antwort abfragen (nach Seitenwechsel oder wenn die Verbindung abbrach), bis sie da ist (höchstens 12 Minuten)
	var abfrageBis = 0;
	function abfrageStart(id) { abfrageBis = Date.now() + 12 * 60 * 1000; abfrageUhr(id); }
	function abfrageUhr(id) {
		if (abfrage) { clearTimeout(abfrage); abfrage = null; }
		if (!offen || !wartet) { return; }
		var chatId = id || aktuell.id;
		if (!chatId) { return; }
		if (!abfrageBis) { abfrageBis = Date.now() + 12 * 60 * 1000; }
		abfrage = setTimeout(function () {
			abfrage = null;
			if (Date.now() > abfrageBis) { wartet = false; zeichneAlles(); return; }
			api('GET', '/chat/' + chatId).then(function (r) {
				if (r.status === 200 && r.daten && r.daten.chat) { uebernehmen(r.daten); } else { abfrageUhr(chatId); }
			}).catch(function () { abfrageUhr(chatId); });
		}, 2000);
	}

	// ---------- Gespräche: neu, Liste, Archiv, Löschen ----------
	function neuesGespraech() {
		gewaehlt = null;   // wieder mit dem Assistenten
		aktuell = { id: null, titel: '', nachrichten: [], agent: null };
		wartet = false;
		spei('hsChatId', null);
		ansichtWechseln('chat');
		eingabe.focus({ preventScroll: true });
	}
	function ansichtWechseln(wohin) {
		ansicht = wohin;
		listeBox.hidden = wohin !== 'liste';
		agentenBox.hidden = wohin !== 'agenten';
		editorBox.hidden = wohin !== 'editor';
		detailsBox.hidden = wohin !== 'details';
		aufgabenBox.hidden = wohin !== 'aufgaben';
		aufgabeBox.hidden = wohin !== 'aufgabe';
		formular.hidden = wohin !== 'chat';
		zurueckKnopf.hidden = wohin === 'chat';
		verlaufKnopfEl.hidden = wohin !== 'chat';
		wurzel.classList.toggle('hs-chat-listenansicht', wohin !== 'chat');
		atZu();
		zeichneAlles();
		// Den Fokus in die neue Ansicht holen: sonst landet er nach Escape oder Speichern auf der Seite, und Escape erreicht das Fenster nicht mehr
		if (offen) {
			var ziel = wohin === 'chat' ? eingabe
				: (wohin === 'agenten' ? agentenBox.querySelector('.ist-aktuell .hs-chat-zeile-haupt') || agentenBox.querySelector('button')
				: (wohin === 'liste' || wohin === 'details' || wohin === 'aufgaben' ? zurueckKnopf : null));
			if (ziel) { ziel.focus({ preventScroll: true }); }
		}
	}
	function listeOeffnen() {
		ansichtWechseln('liste');
		api('GET', '/chat').then(function (r) {
			alleChats = r.status === 200 && r.daten && r.daten.chats ? r.daten.chats : [];
			if (r.daten && typeof r.daten.ungelesen === 'number') { ungelesenZeigen(r.daten.ungelesen); }
			zeichneListe();
		}).catch(function () { alleChats = []; zeichneListe(); });
	}
	function zeichneListe() {
		listeBox.textContent = '';
		if (AG.aufgaben > 0) {
			var eintrag = el('button', 'hs-chat-aufgabeneintrag');
			eintrag.type = 'button';
			eintrag.appendChild(svg(PFADE.uhr));
			eintrag.appendChild(el('span', '', t('aufgaben_eintrag')));
			eintrag.addEventListener('click', function () { aufgabenOeffnen('liste'); });
			listeBox.appendChild(eintrag);
		}
		function abschnitt(titel, chats, archiviert) {
			if (!chats.length) { return; }
			listeBox.appendChild(el('div', 'hs-chat-abschnitt', titel));
			chats.forEach(function (c) {
				var zeile = el('div', 'hs-chat-zeile' + (aktuell.id === c.id ? ' ist-aktuell' : '') + (c.ungelesen ? ' ist-ungelesen' : ''));
				var haupt = el('button', 'hs-chat-zeile-haupt');
				haupt.type = 'button';
				var ca = agentVon(c.agent === null || c.agent === undefined ? 0 : c.agent);
				if (ca && AG.liste.length > 1) { haupt.appendChild(window.HeimstartAgentEditor.symbol(ca, 'klein')); }
				var titelEl = el('span', 'hs-chat-zeile-titel', c.titel || t('neu_titel'));
				if (c.aufgabe) { titelEl.insertBefore(svg(PFADE.uhr), titelEl.firstChild); titelEl.classList.add('hat-uhr'); }
				haupt.appendChild(titelEl);
				if (c.ungelesen) { var pk = el('span', 'hs-chat-zeile-neu'); pk.setAttribute('title', t('neues_ergebnis')); pk.setAttribute('aria-label', t('neues_ergebnis')); haupt.appendChild(pk); }
				haupt.appendChild(el('span', 'hs-chat-zeile-zeit', vor(c.aktiv)));
				haupt.addEventListener('click', function () { ansichtWechseln('chat'); holen(c.id).then(function () { zeichneAlles(); }); });
				zeile.appendChild(haupt);
				var aktionen = el('span', 'hs-chat-zeile-aktionen');
				aktionen.appendChild(zeilenIkon(archiviert ? t('herausholen') : t('archivieren'), 'archiv', function () {
					api('POST', '/chat/' + c.id + '/archiv', { an: !archiviert }).then(function () {
						c.archiviert = !archiviert;
						if (aktuell.id === c.id) { aktuell.archiviert = c.archiviert; }
						zeichneListe();
					});
				}));
				aktionen.appendChild(zeilenIkon(t('loeschen'), 'loeschen', function () {
					api('DELETE', '/chat/' + c.id).then(function () {
						alleChats = alleChats.filter(function (x) { return x.id !== c.id; });
						if (aktuell.id === c.id) { aktuell = { id: null, titel: '', nachrichten: [], agent: null }; spei('hsChatId', null); }
						zeichneListe();
					});
				}));
				zeile.appendChild(aktionen);
				listeBox.appendChild(zeile);
			});
		}
		abschnitt(t('aktuell'), alleChats.filter(function (c) { return !c.archiviert; }), false);
		abschnitt(t('archiv'), alleChats.filter(function (c) { return c.archiviert; }), true);
		if (!alleChats.length) { listeBox.appendChild(el('div', 'hs-chat-liste-leer', t('liste_leer'))); }
		var hinweis = ZUSTAND.tageAktiv > 0 ? (ZUSTAND.tageArchiv > 0 ? t('alt').replace('{a}', ZUSTAND.tageAktiv).replace('{b}', ZUSTAND.tageArchiv) : t('alt_aktiv').replace('{a}', ZUSTAND.tageAktiv)) : '';
		if (hinweis) { listeBox.appendChild(el('div', 'hs-chat-hinweis', hinweis)); }
	}
	function zeilenIkon(titel, name, tat) {
		var b = el('button', 'hs-chat-ikon hs-chat-ikon-klein');
		b.type = 'button';
		b.setAttribute('aria-label', titel);
		b.setAttribute('title', titel);
		b.appendChild(svg(PFADE[name]));
		b.addEventListener('click', function (e) { e.stopPropagation(); tat(); });
		return b;
	}
	// Das gezeigte Gespräch ins Archiv (oder zurück) und ein neues beginnen, wie das Archivieren in einem Postfach
	function aktuellesArchivieren() {
		if (!aktuell.id) { return; }
		var id = aktuell.id, an = !aktuell.archiviert;
		api('POST', '/chat/' + id + '/archiv', { an: an }).then(function () {
			if (an) { neuesGespraech(); } else { aktuell.archiviert = false; zeichneAlles(); }
		});
	}

	// ---------- Agenten: laden, wählen, anlegen ----------
	function agentenLaden(frisch) {
		if (AG.laedt) { return AG.laedt; }
		if (AG.geladen && !frisch) { return Promise.resolve(); }
		AG.laedt = api('GET', '/agenten').then(function (r) {
			if (r.status === 200 && r.daten && r.daten.agenten) {
				var d = r.daten;
				AG.liste = d.agenten; AG.standard = d.standard; AG.darfAnlegen = !!d.darfAnlegen; AG.darfTeilen = !!d.darfTeilen;
				AG.werkzeuge = d.werkzeuge || []; AG.gruppen = d.gruppen || []; AG.ordner = d.ordner || '';
				AG.admin = !!d.admin; AG.internet = d.internet || 'aus'; AG.suche = !!d.suche; AG.aufgaben = d.aufgaben || 0;
				AG.dokumente = d.dokumente !== false;
				AG.geladen = true;
				if (gewaehlt !== null && !agentVon(gewaehlt)) { gewaehlt = null; }
			}
		}).catch(function () { /* später noch einmal */ }).then(function () { AG.laedt = null; zeichneAlles(); });
		return AG.laedt;
	}
	function agentVon(id) {
		for (var i = 0; i < AG.liste.length; i++) { if (AG.liste[i].id === id) { return AG.liste[i]; } }
		return null;
	}
	// Mit wem das gezeigte Gespräch weitergeht; ein neues beginnt mit dem gewählten Agenten oder der Vorgabe
	function aktuellerAgent() {
		var id = aktuell.id && aktuell.nachrichten.length ? (aktuell.agent === null || aktuell.agent === undefined ? 0 : aktuell.agent)
			: (gewaehlt !== null ? gewaehlt : AG.standard);
		return agentVon(id) || (AG.standard !== null ? agentVon(AG.standard) : null) || AG.liste[0] || null;
	}
	// Name und Symbol über jeder Antwort erst, wenn im Gespräch mehr als ein Agent geantwortet hat
	function mehrereAgenten() {
		var ids = {};
		aktuell.nachrichten.forEach(function (n) { if (n.rolle !== 'user') { ids[n.agent === null || n.agent === undefined ? 0 : n.agent] = true; } });
		return Object.keys(ids).length > 1;
	}
	// Wie der Server (Agenten::erwaehnungen): @Name, längster Name zuerst, nicht in E-Mail-Adressen, höchstens drei
	function erwaehnungen(text) {
		var namen = AG.liste.map(function (a) { return [a.id, String(a.name).toLowerCase()]; }).sort(function (x, y) { return y[1].length - x[1].length; });
		var klein = String(text).toLowerCase(), gefunden = [], pos = 0;
		while ((pos = klein.indexOf('@', pos)) >= 0) {
			var vorher = pos > 0 ? klein.charAt(pos - 1) : ' ';
			pos++;
			if (/[\p{L}\p{N}._-]/u.test(vorher)) { continue; }
			var rest = klein.slice(pos, pos + 80);
			for (var i = 0; i < namen.length; i++) {
				var nm = namen[i][1];
				if (nm && rest.indexOf(nm) === 0) {
					var danach = rest.charAt(nm.length);
					if (!danach || !/[\p{L}\p{N}_]/u.test(danach)) {
						if (gefunden.indexOf(namen[i][0]) < 0) { gefunden.push(namen[i][0]); }
						break;
					}
				}
			}
			if (gefunden.length >= 3) { break; }
		}
		return gefunden;
	}
	function zeichneAgentKnopf() {
		var ak = aktuellerAgent();
		eingabe.placeholder = tA('schreib', ak);
		eingabe.setAttribute('aria-label', tA('schreib', ak));
		agentKnopf.textContent = '';
		// Gibt es nur den Assistenten und darf man keine eigenen Agenten anlegen, braucht es keine Auswahl
		var noetig = AG.liste.length > 1 || AG.darfAnlegen;
		agentKnopf.hidden = !ak || !noetig;
		leisteZeigen();
		if (!ak) { return; }
		agentKnopf.setAttribute('title', t('agent_waehlen'));
		agentKnopf.setAttribute('aria-label', t('agent_waehlen') + ' ' + (ak.id === 0 ? NAME : ak.name));
		agentKnopf.appendChild(window.HeimstartAgentEditor.symbol(ak, 'klein'));
		agentKnopf.appendChild(el('span', 'hs-chat-agentwahl-name', ak.id === 0 ? NAME : ak.name));
		agentKnopf.appendChild(svg(PFADE.runter));
	}
	function leisteZeigen() { if (leiste) { leiste.hidden = ansicht !== 'chat' || (agentKnopf.hidden && kontextBox.hidden); } }
	function agentenOeffnen() {
		ansichtWechseln('agenten');
		agentenLaden(true);
	}
	function zeichneAgenten() {
		agentenBox.textContent = '';
		var ak = aktuellerAgent();
		agentenBox.appendChild(el('div', 'hs-chat-agenten-frage', t('agent_waehlen')));
		function abschnitt(titel, liste) {
			if (!liste.length) { return; }
			agentenBox.appendChild(el('div', 'hs-chat-abschnitt', titel));
			liste.forEach(function (a) {
				var zeile = el('div', 'hs-chat-zeile hs-chat-agentzeile' + (ak && ak.id === a.id ? ' ist-aktuell' : ''));
				var haupt = el('button', 'hs-chat-zeile-haupt');
				haupt.type = 'button';
				haupt.setAttribute('aria-pressed', ak && ak.id === a.id ? 'true' : 'false');
				haupt.appendChild(window.HeimstartAgentEditor.symbol(a, 'mittel'));
				var text = el('span', 'hs-chat-agent-text');
				text.appendChild(el('span', 'hs-chat-agent-name', a.id === 0 ? NAME : a.name));
				var unter = a.id === 0 ? '' : (a.beschreibung || '');
				if (a.von) { unter = t('von').replace('{v}', a.von) + (unter ? ' · ' + unter : ''); }
				if (unter) { text.appendChild(el('span', 'hs-chat-agent-info', unter)); }
				haupt.appendChild(text);
				if (ak && ak.id === a.id) { var h = svg(PFADE.haken); h.classList.add('hs-chat-agent-haken'); haupt.appendChild(h); }
				haupt.addEventListener('click', function () { agentWaehlen(a); });
				zeile.appendChild(haupt);
				// Ein Knopf je Agent (sichtbar beim Darüberfahren): eigene bearbeiten, vorgefertigte und den Assistenten als Administrator
				// in der Verwaltung, alle anderen ansehen (was sie dürfen)
				var aktionen = el('span', 'hs-chat-zeile-aktionen');
				var anzeigeName = a.id === 0 ? NAME : a.name;
				if (a.eigen && !a.vorgefertigt) {
					aktionen.appendChild(zeilenIkon(t('bearbeiten') + ': ' + anzeigeName, 'stift', function () { editorOeffnen(a); }));
				} else if (AG.admin && (a.id === 0 ? a.motor === 'openclaw' : a.vorgefertigt)) {
					aktionen.appendChild(zeilenIkon(t('einstellungen') + ': ' + anzeigeName, 'zahnrad', function () { location.href = verwaltungAdresse(a); }));
				} else {
					aktionen.appendChild(zeilenIkon(t('details') + ' ' + anzeigeName, 'info', function () { detailsOeffnen(a); }));
				}
				zeile.appendChild(aktionen);
				agentenBox.appendChild(zeile);
			});
		}
		abschnitt(t('vorgefertigt'), AG.liste.filter(function (a) { return a.vorgefertigt; }));
		abschnitt(t('eigene'), AG.liste.filter(function (a) { return a.eigen && !a.vorgefertigt; }));
		abschnitt(t('geteilt'), AG.liste.filter(function (a) { return !a.eigen && !a.vorgefertigt; }));
		if (!AG.liste.length && AG.geladen) { agentenBox.appendChild(el('div', 'hs-chat-liste-leer', t('kein_agent'))); }
		if (AG.darfAnlegen) {
			var neu = el('button', 'hs-chat-agent-neu');
			neu.type = 'button';
			neu.appendChild(svg(PFADE.plus));
			neu.appendChild(el('span', '', t('erstellen')));
			neu.addEventListener('click', function () { editorOeffnen(null); });
			agentenBox.appendChild(neu);
		}
		if (AG.liste.some(function (a) { return a.motor === 'nextcloud'; })) { agentenBox.appendChild(dokumenteSchalter()); }
		if (AG.liste.length > 1) { agentenBox.appendChild(el('div', 'hs-chat-hinweis', t('at_hinweis'))); }
	}
	// Zugriff aller Agenten auf die eigenen Dokumente (0.12.0, Matthias: „automatisch Zugriff, außer man verbietet ihn“)
	function dokumenteSchalter() {
		var zeile = el('div', 'hs-chat-dokumente' + (AG.dokumente ? ' ist-an' : ''));
		var schalter = el('label', 'hs-chat-dokumente-schalter');
		var box = el('input');
		box.type = 'checkbox';
		box.setAttribute('role', 'switch');
		box.checked = AG.dokumente;
		var text = el('span', 'hs-chat-agent-text');
		text.appendChild(el('span', 'hs-chat-agent-name', t('dok_titel')));
		var info = el('span', 'hs-chat-agent-info', AG.dokumente ? t('dok_an') : t('dok_aus'));
		text.appendChild(info);
		schalter.appendChild(svg(PFADE.datei));
		schalter.appendChild(text);
		schalter.appendChild(box);
		schalter.appendChild(el('span', 'hs-chat-dokumente-spur'));
		box.addEventListener('change', function () {
			var an = box.checked;
			box.disabled = true;
			api('POST', '/agenten/dokumente', { an: an }).then(function (r) {
				if (r.status !== 200 || !r.daten) { throw new Error('dokumente'); }
				AG.dokumente = r.daten.dokumente !== false;
				kontextAus = !AG.dokumente;
				zeichneKontext();
				return agentenLaden(true);
			}).catch(function () {
				box.checked = AG.dokumente;
				info.textContent = t('dok_fehler');
			}).then(function () { box.disabled = false; });
		});
		zeile.appendChild(schalter);
		var h = window.HeimstartErklaerung ? window.HeimstartErklaerung.knopf('dokumente', t('dok_titel')) : null;
		if (h) { zeile.appendChild(h); }
		return zeile;
	}
	// Wählt man im laufenden Gespräch einen anderen Agenten, antwortet ab jetzt er; ist noch kein Gespräch da, beginnt es mit ihm.
	// Das nächste neue Gespräch beginnt wieder mit dem Assistenten (0.13.0).
	function agentWaehlen(a) {
		gewaehlt = a.id;
		if (aktuell.id) {
			aktuell.agent = a.id;
			api('POST', '/chat/' + aktuell.id + '/agent', { agent: a.id }).catch(function () { /* beim nächsten Senden */ });
		}
		ansichtWechseln('chat');
		eingabe.focus({ preventScroll: true });
	}
	function editorOeffnen(a) {
		bearbeitet = a;
		ansichtWechseln('editor');
		editorBox.textContent = '';
		window.HeimstartAgentEditor.oeffnen(editorBox, {
			agent: a, werkzeuge: AG.werkzeuge, gruppen: AG.darfTeilen ? AG.gruppen : [], verwaltung: false, ordner: AG.ordner,
			schritte: !a, internetMax: AG.internet, suche: AG.suche,
			namen: AG.liste.map(function (x) { return String(x.id === 0 ? NAME : x.name).toLowerCase(); }),
			entwurf: function (d) {
				var rechte = d.werkzeuge.map(function (g) { return window.HeimstartAgentEditor.rechtName(g); });
				return api('POST', '/agenten/entwurf', { name: d.name, beschreibung: d.beschreibung, anweisung: d.anweisung, rechte: rechte, sprache: d.sprache }).then(function (r) {
					if (r.status === 200 && r.daten && r.daten.anweisung) { return r.daten.anweisung; }
					throw (r.daten && r.daten.fehler) || 'fehler';
				});
			},
			speichern: function (d) {
				return api(a ? 'PUT' : 'POST', a ? '/agenten/' + a.id : '/agenten', { agent: d }).then(function (r) {
					if (r.status === 200 && r.daten && r.daten.agent) {
						var neuer = r.daten.agent;
						return agentenLaden(true).then(function () {
							if (!a) { agentWaehlen(agentVon(neuer.id) || neuer); } else { ansichtWechseln('agenten'); }
						});
					}
					throw (r.daten && r.daten.fehler) || 'fehler';
				});
			},
			loeschen: a ? function () {
				return api('DELETE', '/agenten/' + a.id).then(function (r) {
					if (r.status !== 200) { throw 'fehler'; }
					if (gewaehlt === a.id) { gewaehlt = null; }
					return agentenLaden(true).then(function () { ansichtWechseln('agenten'); });
				});
			} : null,
			schliessen: function () { ansichtWechseln('agenten'); }
		});
		if (a) { var erstes = editorBox.querySelector('input'); if (erstes) { erstes.focus({ preventScroll: true }); } }
	}

	// ---------- Details: was ein Agent darf (für Agenten, die man nicht selbst bearbeiten kann) ----------
	function verwaltungAdresse(a) {
		return webroot() + '/index.php/settings/admin/heimstart' + (a.id === 0 ? '#hs-verw-chat' : '#agent-' + a.id);
	}
	function detailsOeffnen(a) {
		detailsAgent = a;
		ansichtWechseln('details');
	}
	function zeichneDetails() {
		detailsBox.textContent = '';
		var a = detailsAgent ? agentVon(detailsAgent.id) || detailsAgent : null;
		if (!a) { return; }
		var E = window.HeimstartAgentEditor;
		var kopf = el('div', 'hs-chat-details-kopf');
		kopf.appendChild(E.symbol(a, 'gross'));
		var name = el('div', 'hs-chat-details-name');
		name.appendChild(el('strong', '', a.id === 0 ? NAME : a.name));
		if (a.von) { name.appendChild(el('span', 'hs-chat-agent-info', t('von').replace('{v}', a.von))); }
		kopf.appendChild(name);
		detailsBox.appendChild(kopf);
		if (a.id !== 0 && a.beschreibung) { detailsBox.appendChild(el('p', 'hs-chat-details-text', a.beschreibung)); }
		if (a.id === 0) {
			detailsBox.appendChild(el('p', 'hs-chat-details-text', t('d_assistent')));
		}
		// Der eingebaute Assistent (0.13.0) zeigt seine Rechte wie jeder Agent; der Assistent über OpenClaw hat keine Liste
		if (a.id !== 0 || a.motor === 'nextcloud') {
			detailsBox.appendChild(el('div', 'hs-chat-abschnitt', t('details')));
			var liste = el('ul', 'hs-chat-details-liste');
			(a.werkzeuge || []).forEach(function (g) {
				var li = el('li', 'hs-chat-details-recht');
				li.appendChild(el('span', '', E.rechtName(g)));
				var h = window.HeimstartErklaerung ? window.HeimstartErklaerung.knopf(g, E.rechtName(g)) : null;
				if (h) { li.appendChild(h); }
				liste.appendChild(li);
			});
			if (a.internet && a.internet !== 'aus') {
				var li = el('li', 'hs-chat-details-recht');
				li.appendChild(el('span', '', t('internet') + ': ' + E.stufeName(a.internet)));
				var hi = window.HeimstartErklaerung ? window.HeimstartErklaerung.knopf('internet', t('internet')) : null;
				if (hi) { li.appendChild(hi); }
				liste.appendChild(li);
				if (a.internet === 'liste' && a.seiten && a.seiten.length) {
					liste.appendChild(el('li', 'hs-chat-details-seiten', t('seiten') + ': ' + a.seiten.join(', ')));
				}
			}
			if (!liste.children.length) { liste.appendChild(el('li', 'hs-chat-details-leer', t('darf_nichts'))); }
			detailsBox.appendChild(liste);
			if (a.id !== 0) { detailsBox.appendChild(el('p', 'hs-chat-hinweis', a.vorgefertigt ? t('d_vorgefertigt') : t('d_geteilt'))); }
		}
		var los = el('button', 'hs-chat-details-los');
		los.type = 'button';
		los.textContent = t('mit_sprechen').replace('{a}', a.id === 0 ? NAME : a.name);
		los.addEventListener('click', function () { agentWaehlen(a); });
		detailsBox.appendChild(los);
	}

	// ---------- Anfragen im Gespräch: Rechte und Änderungen an Dateien ----------
	function anfrageKarte(an, agent) {
		var karte = el('div', 'hs-chat-anfrage hs-chat-anfrage-' + an.art + ' ist-' + an.status);
		karte.setAttribute('role', 'group');
		var E = window.HeimstartAgentEditor;
		var wer = agent ? (agent.id === 0 ? NAME : agent.name) : '…';
		if (an.art === 'recht') {
			karte.setAttribute('aria-label', t('recht_titel').replace('{a}', wer));
			var kopf = el('div', 'hs-chat-anfrage-kopf');
			kopf.appendChild(el('span', 'hs-chat-anfrage-titel', t('recht_titel').replace('{a}', wer)));
			karte.appendChild(kopf);
			var recht = el('div', 'hs-chat-anfrage-rechtname');
			recht.appendChild(el('strong', '', E.rechtName(an.recht)));
			var h = window.HeimstartErklaerung ? window.HeimstartErklaerung.knopf(an.recht, E.rechtName(an.recht)) : null;
			if (h) { recht.appendChild(h); }
			karte.appendChild(recht);
			if (an.grund) { karte.appendChild(el('p', 'hs-chat-anfrage-grund', an.grund)); }
			if (an.status === 'offen') {
				var knoepfe = el('div', 'hs-chat-anfrage-knoepfe');
				knoepfe.appendChild(kartenKnopf(t('recht_gespraech'), true, function (b) { entscheiden(an, 'gespraech', b); }));
				if (an.immer) { knoepfe.appendChild(kartenKnopf(t('recht_immer'), false, function (b) { entscheiden(an, 'immer', b); })); }
				knoepfe.appendChild(kartenKnopf(t('recht_nein'), false, function (b) { entscheiden(an, 'nein', b); }));
				karte.appendChild(knoepfe);
			} else {
				karte.appendChild(el('div', 'hs-chat-anfrage-status', an.status === 'erlaubt' ? t(an.umfang === 'immer' ? 'st_erlaubt_immer' : 'st_erlaubt_gespraech') : t('st_' + an.status)));
			}
		} else if (an.art === 'aufgabe') {
			// Vorschlag einer wiederkehrenden Aufgabe (0.11.0)
			var au = an.aufgabe || {};
			karte.setAttribute('aria-label', t('ka_titel').replace('{a}', wer));
			var kopf3 = el('div', 'hs-chat-anfrage-kopf');
			kopf3.appendChild(svg(PFADE.uhr));
			kopf3.appendChild(el('span', 'hs-chat-anfrage-titel', t('ka_titel').replace('{a}', wer)));
			karte.appendChild(kopf3);
			var aName = el('div', 'hs-chat-anfrage-rechtname');
			aName.appendChild(el('strong', '', au.titel || ''));
			karte.appendChild(aName);
			karte.appendChild(el('div', 'hs-chat-anfrage-wann', window.HeimstartAufgaben ? window.HeimstartAufgaben.rhythmusText(au) : (au.zeit || '')));
			karte.appendChild(el('p', 'hs-chat-anfrage-grund hs-chat-anfrage-aufgabentext', au.text || ''));
			if (an.status === 'offen') {
				var k3 = el('div', 'hs-chat-anfrage-knoepfe');
				k3.appendChild(kartenKnopf(t('ka_anlegen'), true, function (b) { entscheiden(an, 'anlegen', b); }));
				k3.appendChild(kartenKnopf(t('ka_nein'), false, function (b) { entscheiden(an, 'nein', b); }));
				karte.appendChild(k3);
			} else {
				var st3 = el('div', 'hs-chat-anfrage-status', t(an.status === 'veraltet' ? 'st_veraltet' : 'st_' + an.status));
				if (an.status === 'angelegt') {
					var ansehen = kartenKnopf(t('ka_ansehen'), false, function () { aufgabenOeffnen('chat'); });
					ansehen.classList.add('hs-chat-anfrage-rueck');
					st3.appendChild(ansehen);
				}
				karte.appendChild(st3);
			}
		} else {
			var d = an.datei || {};
			karte.setAttribute('aria-label', t('aend_titel').replace('{d}', d.name || ''));
			var kopf2 = el('div', 'hs-chat-anfrage-kopf');
			kopf2.appendChild(svg(PFADE.datei));
			kopf2.appendChild(el('span', 'hs-chat-anfrage-titel', t('aend_titel').replace('{d}', d.name || '')));
			if (d.link) {
				var l = el('a', 'hs-chat-anfrage-link', t('aend_oeffnen'));
				l.href = d.link;
				kopf2.appendChild(l);
			}
			karte.appendChild(kopf2);
			if (an.status === 'offen' || an.status === 'uebernommen' || an.status === 'rueckgaengig') { karte.appendChild(vorschauKnoten(an)); }
			if (an.status === 'offen') {
				karte.appendChild(el('p', 'hs-chat-anfrage-grund', t('aend_hinweis')));
				var k2 = el('div', 'hs-chat-anfrage-knoepfe');
				k2.appendChild(kartenKnopf(t('uebernehmen'), true, function (b) { entscheiden(an, 'uebernehmen', b); }));
				k2.appendChild(kartenKnopf(t('verwerfen'), false, function (b) { entscheiden(an, 'verwerfen', b); }));
				karte.appendChild(k2);
			} else {
				var st = el('div', 'hs-chat-anfrage-status', t(an.status === 'veraltet' ? 'st_veraltet_aend' : 'st_' + an.status));
				if (an.status === 'uebernommen') {
					var r = kartenKnopf(t('rueckgaengig'), false, function (b) { zuruecknehmen(an, b); });
					r.classList.add('hs-chat-anfrage-rueck');
					st.appendChild(r);
				}
				karte.appendChild(st);
			}
		}
		if (kartenMeldung[an.id]) { var m = el('p', 'hs-chat-anfrage-meldung', kartenMeldung[an.id]); m.setAttribute('role', 'alert'); karte.appendChild(m); }
		return karte;
	}
	function kartenKnopf(text, primaer, tat) {
		var b = el('button', 'hs-chat-anfrage-knopf' + (primaer ? ' ist-primaer' : ''), text);
		b.type = 'button';
		b.addEventListener('click', function () { tat(b); });
		return b;
	}
	// Vorschau: bei Textdateien die geänderten Zeilen, bei Office-Dateien die ersetzten Stellen (vorher/nachher, [[…]] markiert)
	function vorschauKnoten(an) {
		var v = an.vorschau || {};
		var box = el('div', 'hs-chat-vorschau');
		if (an.dateiart === 'text') {
			box.appendChild(el('div', 'hs-chat-vorschau-zahlen', t('aend_zahlen').replace('{p}', v.hinzu || 0).replace('{m}', v.entfernt || 0)));
			(v.bloecke || []).forEach(function (b) {
				var block = el('div', 'hs-chat-diff');
				block.appendChild(el('div', 'hs-chat-diff-kopf', t('aend_zeile').replace('{z}', b.neu)));
				(b.zeilen || []).forEach(function (z) {
					var zeile = el('div', 'hs-chat-diff-zeile ' + (z[0] === '+' ? 'ist-neu' : (z[0] === '-' ? 'ist-alt' : 'ist-gleich')));
					zeile.appendChild(el('span', 'hs-chat-diff-zeichen', z[0] === '=' ? ' ' : (z[0] === '+' ? '+' : '−')));
					zeile.appendChild(el('span', 'hs-chat-diff-text', z[1] === '' ? ' ' : z[1]));
					block.appendChild(zeile);
				});
				box.appendChild(block);
			});
			if (v.gekuerzt) { box.appendChild(el('div', 'hs-chat-vorschau-zahlen', t('aend_gekuerzt'))); }
			return box;
		}
		(v.ersetzungen || []).forEach(function (e) {
			var stelle = el('div', 'hs-chat-ersetzung');
			stelle.appendChild(markiert(e.vorher || e.alt, 'del', t('aend_vorher')));
			stelle.appendChild(markiert(e.nachher || e.neu, 'ins', t('aend_nachher')));
			if (e.anzahl > 1) { stelle.appendChild(el('div', 'hs-chat-vorschau-zahlen', t('aend_mal').replace('{z}', e.anzahl))); }
			box.appendChild(stelle);
		});
		return box;
	}
	function markiert(text, tag, titel) {
		var zeile = el('div', 'hs-chat-ersetzung-' + tag);
		zeile.appendChild(el('span', 'hs-chat-ersetzung-titel', titel));
		var inhalt = el('span', 'hs-chat-ersetzung-text');
		String(text || '').split(/(\[\[[\s\S]*?\]\])/).forEach(function (teil) {
			if (/^\[\[[\s\S]*\]\]$/.test(teil)) { inhalt.appendChild(el(tag, '', teil.slice(2, -2))); } else if (teil) { inhalt.appendChild(document.createTextNode(teil)); }
		});
		zeile.appendChild(inhalt);
		return zeile;
	}
	function entscheiden(an, entscheidung, knopf) {
		if (!aktuell.id) { return; }
		var id = aktuell.id;
		var weiter = an.art === 'recht' && entscheidung !== 'nein';
		if (weiter && wartet) { kartenMeldung[an.id] = t('laeuft'); zeichneAlles(); return; }
		delete kartenMeldung[an.id];
		Array.prototype.forEach.call(knopf.parentNode.querySelectorAll('button'), function (b) { b.disabled = true; });
		if (weiter) {
			// Der Agent macht gleich weiter: wie beim Senden einen Platzhalter zeigen
			wartet = true;
			aktuell.nachrichten.push({ id: -2, rolle: 'assistant', text: '', status: 'laeuft', kontext: null, zeit: Math.floor(Date.now() / 1000), agent: an.agent });
			zeichneAlles();
		}
		api('POST', '/chat/' + id + '/anfrage/' + an.id, { entscheidung: entscheidung }).then(function (r) {
			if (r.daten && r.daten.chat && r.daten.nachrichten) {
				if (r.status !== 200) {
					var fe = r.daten.fehler;
					kartenMeldung[an.id] = fe === 'nicht_erlaubt' ? t('f_nicht_erlaubt') : (fe === 'abgelaufen' ? t('st_abgelaufen')
						: (fe === 'grenze' || fe === 'aus' || fe === 'agent' ? t('f_' + fe) : t('f_entschieden')));
				} else if (an.art === 'aufgabe') { AU.geladen = false; }
				if (aktuell.id === id) { uebernehmen(r.daten); }
				return;
			}
			if (weiter && !(r.daten && r.daten.fehler) && r.status >= 500) { abfrageStart(id); return; }
			kartenMeldung[an.id] = r.daten && r.daten.fehler === 'laeuft' ? t('laeuft') : t('f_anfrage');
			holen(id);
		}, function () {
			if (weiter) { abfrageStart(id); return; }
			kartenMeldung[an.id] = t('f_anfrage');
			holen(id);
		});
	}
	function zuruecknehmen(an, knopf) {
		if (!aktuell.id) { return; }
		var id = aktuell.id;
		knopf.disabled = true;
		delete kartenMeldung[an.id];
		api('POST', '/chat/' + id + '/anfrage/' + an.id + '/rueckgaengig', {}).then(function (r) {
			if (r.status !== 200) { kartenMeldung[an.id] = r.status === 409 ? t('f_rueck') : t('f_anfrage'); }
			if (r.daten && r.daten.chat && r.daten.nachrichten && aktuell.id === id) { uebernehmen(r.daten); } else { holen(id); }
		}, function () { kartenMeldung[an.id] = t('f_anfrage'); holen(id); });
	}

	// ---------- Wiederkehrende Aufgaben (0.11.0, Liste und Formular in aufgaben.js) ----------
	function aufgabenLaden() {
		return api('GET', '/aufgaben').then(function (r) {
			if (r.status === 200 && r.daten) { AU.liste = r.daten.aufgaben || []; AU.max = r.daten.max || 0; AU.geladen = true; }
		}).catch(function () { /* beim nächsten Öffnen */ });
	}
	// zurueck: wohin „Zurück“ aus der Liste führt ('liste' oder 'chat')
	function aufgabenOeffnen(zurueck) {
		AU.zurueck = zurueck || 'liste';
		ansichtWechseln('aufgaben');
		Promise.all([aufgabenLaden(), agentenLaden()]).then(function () { if (ansicht === 'aufgaben') { zeichneAufgaben(); } });
	}
	// Aufgaben erledigen nur Agenten mit Unterbau Nextcloud (der Assistent plant in OpenClaw selbst)
	function aufgabenAgenten() { return AG.liste.filter(function (a) { return a.motor === 'nextcloud'; }); }
	function neuZeichnen() { if (ansicht === 'aufgaben') { zeichneAufgaben(); } }
	function zeichneAufgaben() {
		if (!window.HeimstartAufgaben || !aufgabenBox) { return; }
		window.HeimstartAufgaben.liste(aufgabenBox, {
			aufgaben: AU.liste, max: AU.max || AG.aufgaben, kannAnlegen: aufgabenAgenten().length > 0,
			agentVon: agentVon, symbol: function (a) { return window.HeimstartAgentEditor.symbol(a, 'mittel'); }, ikon: zeilenIkon,
			oeffnen: function (a) { ansichtWechseln('chat'); holen(a.chat).then(function () { zeichneAlles(); }); },
			bearbeiten: aufgabeBearbeiten,
			jetzt: aufgabeJetzt,
			aktiv: function (a, an) { api('POST', '/aufgaben/' + a.id + '/aktiv', { an: an }).then(aufgabenLaden).then(neuZeichnen); },
			loeschen: function (a) {
				api('DELETE', '/aufgaben/' + a.id).then(function () {
					if (aktuell.aufgabe && aktuell.aufgabe.id === a.id) { aktuell.aufgabe = null; }
					return aufgabenLaden();
				}).then(neuZeichnen);
			}
		});
	}
	function aufgabeBearbeiten(a) {
		AU.bearbeitet = a;
		ansichtWechseln('aufgabe');
		var ak = aktuellerAgent();
		window.HeimstartAufgaben.formular(aufgabeBox, {
			aufgabe: a, agenten: aufgabenAgenten(), agent: ak && ak.motor === 'nextcloud' ? ak.id : null,
			abbrechen: function () { ansichtWechseln('aufgaben'); },
			speichern: function (d) {
				return api(a ? 'PUT' : 'POST', a ? '/aufgaben/' + a.id : '/aufgaben', { aufgabe: d }).then(function (r) {
					if (r.status === 200 && r.daten && r.daten.aufgabe) {
						if (aktuell.aufgabe && aktuell.aufgabe.id === r.daten.aufgabe.id) { aktuell.aufgabe = r.daten.aufgabe; }
						return aufgabenLaden().then(function () { ansichtWechseln('aufgaben'); });
					}
					throw (r.daten && r.daten.fehler) || 'fehler';
				});
			}
		});
	}
	// Jetzt ausführen: das Gespräch der Aufgabe zeigen, während der Agent arbeitet (der Server antwortet erst am Ende)
	function aufgabeJetzt(a) {
		var anfrage = api('POST', '/aufgaben/' + a.id + '/jetzt', {});
		a.laeuft = true;
		if (a.chat) {
			ansichtWechseln('chat');
			setTimeout(function () { holen(a.chat).then(function () { if (aktuell.id === a.chat && wartet) { abfrageStart(a.chat); } }); }, 900);
		} else { neuZeichnen(); }
		anfrage.then(function (r) {
			var cid = r.daten && r.daten.chat;
			aufgabenLaden().then(neuZeichnen);
			if (cid && (aktuell.id === cid || aktuell.id === a.chat || ansicht === 'aufgaben')) {
				if (ansicht !== 'chat') { ansichtWechseln('chat'); }
				holen(cid);
			}
		}, function () { /* Verbindung weg: das Gespräch fragt selbst ab */ });
	}
	// Link aus einer Benachrichtigung: #hs-chat-<id> öffnet das Gespräch
	function sprungPruefen() {
		var m = /^#hs-chat-(\d+)$/.exec(location.hash || '');
		if (!m) { return false; }
		try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ohne */ }
		var id = parseInt(m[1], 10);
		spei('hsChatId', String(id));
		if (offen) { ansichtWechseln('chat'); holen(id); } else { aktuell = { id: null, titel: '', nachrichten: [], agent: null }; oeffnen(true); }
		return true;
	}

	// ---------- @-Vorschläge beim Tippen ----------
	var atStand = { anfang: -1, treffer: [], wahl: 0 };
	function atOffen() { return atBox && !atBox.hidden; }
	function atZu() { if (atBox) { atBox.hidden = true; atBox.textContent = ''; } atStand.anfang = -1; }
	function atPruefen() {
		if (AG.liste.length < 2) { atZu(); return; }
		var bis = eingabe.selectionStart, wert = eingabe.value.slice(0, bis);
		var m = /(^|[^\p{L}\p{N}._-])@([^\s@]{0,30})$/u.exec(wert);
		if (!m) { atZu(); return; }
		var such = m[2].toLowerCase();
		var treffer = AG.liste.filter(function (a) { return String(a.id === 0 ? NAME : a.name).toLowerCase().indexOf(such) === 0; });
		if (!treffer.length) { atZu(); return; }
		atStand = { anfang: bis - m[2].length - 1, treffer: treffer.slice(0, 6), wahl: 0 };
		atZeichnen();
	}
	function atZeichnen() {
		atBox.textContent = '';
		atStand.treffer.forEach(function (a, i) {
			var b = el('button', 'hs-chat-at-eintrag' + (i === atStand.wahl ? ' ist-gewaehlt' : ''));
			b.type = 'button';
			b.setAttribute('role', 'option');
			b.setAttribute('aria-selected', i === atStand.wahl ? 'true' : 'false');
			b.tabIndex = -1;
			b.appendChild(window.HeimstartAgentEditor.symbol(a, 'klein'));
			b.appendChild(el('span', 'hs-chat-at-name', a.id === 0 ? NAME : a.name));
			if (a.id !== 0 && a.beschreibung) { b.appendChild(el('span', 'hs-chat-at-info', a.beschreibung)); }
			b.addEventListener('mousedown', function (e) { e.preventDefault(); atNehmen(a); });
			atBox.appendChild(b);
		});
		atBox.hidden = false;
	}
	function atNehmen(a) {
		var bis = eingabe.selectionStart, name = a.id === 0 ? NAME : a.name;
		var vorne = eingabe.value.slice(0, atStand.anfang) + '@' + name + ' ';
		eingabe.value = vorne + eingabe.value.slice(bis).replace(/^\S*\s?/, '');
		eingabe.setSelectionRange(vorne.length, vorne.length);
		atZu();
		wachsen();
		sendeKnopf.disabled = wartet || !eingabe.value.trim();
		eingabe.focus({ preventScroll: true });
	}
	// Pfeile wählen, Enter oder Tab übernehmen, Escape schließt nur die Vorschläge (nicht den Chat)
	function atTaste(e) {
		var n = atStand.treffer.length;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			atStand.wahl = (atStand.wahl + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
			atZeichnen();
			return true;
		}
		if ((e.key === 'Enter' && !e.shiftKey && !e.isComposing) || e.key === 'Tab') {
			e.preventDefault();
			atNehmen(atStand.treffer[atStand.wahl]);
			return true;
		}
		return false;
	}

	// Für die Chat-Leiste der Startseite (kichat.js, 0.12.0): Gibt es kein Talk-Gespräch mit dem Assistenten, schickt sie Fragen hierher.
	// Jede Frage beginnt ein neues Gespräch mit dem gewählten Agenten (oder der Vorgabe) und öffnet das Fenster.
	window.hsKiChat = {
		frage: function (text) {
			text = String(text || '').trim();
			if (!text) { return; }
			bauen();
			agentenLaden().then(function () {
				if (wartet) { oeffnen(true); fehlerZeigen(t('laeuft')); return; }
				neuesGespraech();
				oeffnen(true, false);
				ansichtWechseln('chat');
				senden(text);
			});
		}
	};

	// ---------- Start ----------
	function start() {
		// Das Symbol hängt in der Kopfleiste, die Nextcloud erst nach dem Laden zeichnet
		if (!kopfEinhaengen()) {
			var beobachter = new MutationObserver(function () { if (kopfEinhaengen()) { beobachter.disconnect(); nachStart(); } });
			beobachter.observe(document.body, { childList: true, subtree: true });
			setTimeout(function () { beobachter.disconnect(); }, 15000);
		} else { nachStart(); }
	}
	var gestartet = false;
	function nachStart() {
		if (gestartet) { return; }
		gestartet = true;
		bauen();
		window.addEventListener('hashchange', sprungPruefen);
		if (sprungPruefen()) { return; }
		// Nach einem Seitenwechsel offen bleiben (das Fenster zeigt dasselbe Gespräch weiter)
		if (lies('hsChatOffen') === '1') { oeffnen(true, true); }
	}
	// Strg/Cmd + Umschalt + Leertaste öffnet und schließt den Chat von überall
	document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'Space') { e.preventDefault(); umschalten(); } });

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
