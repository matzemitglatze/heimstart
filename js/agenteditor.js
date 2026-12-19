/*
 * Formular für einen Agenten (18.12.2026): im Chat-Fenster für eigene Agenten (chat.js) und auf der Verwaltungsseite für vorgefertigte
 * (verwaltung.js). Dazu das runde Symbol eines Agenten, das beide Seiten zeigen. Texte de, en, es, fr nach der Sprache der Seite.
 *
 * Grundsatz, den das Formular erklärt: Ein Agent arbeitet immer mit den Rechten der Person, die gerade mit ihm spricht, nie mit mehr.
 * Geteilt wird nur der Agent (Name, Anweisung, Werkzeuge), nie Daten.
 *
 * Seit 0.10.0 (18.12.2026, Wünsche von Matthias): Ein neuer Agent entsteht im Chat Schritt für Schritt (Aussehen und Name, Aufgabe, Rechte,
 * Teilen und Zusammenfassung); Bearbeiten bleibt eine Seite, weil man dann meist nur eine Sache ändert. Jedes Recht hat einen ?-Knopf
 * (erklaerung.js). Neu: „Bestehende Dateien ändern“ (nur nach Bestätigung im Chat) und Internet in Stufen (aus, nur bestimmte Seiten, ganzes
 * Internet; nur lesen). Auf Wunsch schreibt das Sprachmodell einen Entwurf der Anweisung.
 */
(function () {
	'use strict';

	var TEXTE = {
		de: { neu: 'Neuer Agent', bearbeiten: 'Agent bearbeiten', aussehen: 'Symbol und Farbe', name: 'Name', name_hilfe: 'Ins Gespräch holst du ihn mit @{n}',
			beschreibung: 'Kurzbeschreibung', beschreibung_ph: 'Wobei hilft der Agent?', anweisung: 'Anweisung',
			anweisung_ph: 'Was soll der Agent tun, wie soll er antworten, worauf achten? Zum Beispiel: „Du prüfst Angebote auf Fehler und fehlende Angaben. Antworte mit einer kurzen Liste.“',
			werkzeuge: 'Was darf der Agent?', werkzeuge_hinweis: 'Der Agent arbeitet immer mit den Rechten der Person, die gerade mit ihm spricht, nie mit mehr. Er kann nichts verschicken, nichts teilen und nichts löschen.',
			w_dateien_lesen: 'Dateien lesen', i_dateien_lesen: 'suchen, Ordner ansehen, Inhalte lesen',
			w_dateien_anlegen: 'Neue Dateien anlegen', i_dateien_anlegen: 'nur im Ordner „{o}“, überschreibt nichts',
			w_termine_lesen: 'Termine lesen', i_termine_lesen: 'alle Kalender, die die Person sieht',
			w_termine_anlegen: 'Termine eintragen', i_termine_anlegen: 'nur in eigene Kalender, ohne Einladungen',
			w_kontakte_lesen: 'Kontakte lesen', i_kontakte_lesen: 'Adressbücher durchsuchen',
			w_wissen: 'Wissen durchsuchen', i_wissen: 'Fragen an alle Dateien, die die Person lesen darf',
			nicht_da: 'auf diesem Server nicht eingerichtet', keine_werkzeuge: 'Ohne Haken arbeitet der Agent nur mit dem, was im Gespräch steht.',
			teilen: 'Teilen', alle: 'Alle Konten', teilen_hinweis: 'Ohne Haken siehst nur du den Agenten. Geteilt wird nur der Agent, nie deine Daten: Jede Person nutzt ihn mit ihren eigenen Rechten. Wer ihn geteilt bekommt, kann mit ihm nichts anlegen, nur lesen.',
			teilen_hinweis_verwaltung: 'Ohne Haken sieht niemand den Agenten.', unterbau: 'Unterbau', unterbau_nc: 'Nextcloud: Werkzeuge mit den Rechten der fragenden Person',
			unterbau_oc: 'OpenClaw-Agent: arbeitet mit dem Konto des Assistenten', unterbau_oc_hinweis: 'Ein OpenClaw-Agent sieht alles, was mit dem Konto des Assistenten geteilt ist, egal wer fragt. Nur für Gruppen freigeben, die das sehen dürfen.',
			ziel: 'Agent im Gateway', speichern: 'Speichern', abbrechen: 'Abbrechen', loeschen: 'Löschen', loeschen_frage: 'Agenten „{n}“ löschen?',
			f_name_fehlt: 'Bitte einen Namen eingeben.', f_name_doppelt: 'Diesen Namen gibt es schon.', f_name_zeichen: 'Der Name darf kein @, < oder > enthalten.',
			f_zu_lang: 'Ein Text ist zu lang.', f_nicht_erlaubt: 'Das darfst du nicht.', f_nicht_eingerichtet: 'Das Sprachmodell für Agenten ist noch nicht eingerichtet.',
			f_ziel: 'Bitte einen Agenten im Gateway wählen.', f_fehler: 'Das Speichern ist fehlgeschlagen.' },
		en: { neu: 'New agent', bearbeiten: 'Edit agent', aussehen: 'Icon and colour', name: 'Name', name_hilfe: 'Bring it into a conversation with @{n}',
			beschreibung: 'Short description', beschreibung_ph: 'What does the agent help with?', anweisung: 'Instructions',
			anweisung_ph: 'What should the agent do, how should it answer, what should it watch for? For example: “You check offers for mistakes and missing details. Answer with a short list.”',
			werkzeuge: 'What may the agent do?', werkzeuge_hinweis: 'The agent always works with the permissions of the person talking to it, never more. It cannot send, share or delete anything.',
			w_dateien_lesen: 'Read files', i_dateien_lesen: 'search, look into folders, read contents',
			w_dateien_anlegen: 'Create new files', i_dateien_anlegen: 'only in the folder “{o}”, overwrites nothing',
			w_termine_lesen: 'Read events', i_termine_lesen: 'all calendars the person can see',
			w_termine_anlegen: 'Add events', i_termine_anlegen: 'only to own calendars, no invitations',
			w_kontakte_lesen: 'Read contacts', i_kontakte_lesen: 'search address books',
			w_wissen: 'Search knowledge', i_wissen: 'questions to all files the person may read',
			nicht_da: 'not set up on this server', keine_werkzeuge: 'Without ticks the agent only works with what is in the conversation.',
			teilen: 'Share', alle: 'All accounts', teilen_hinweis: 'Without ticks only you see the agent. Only the agent is shared, never your data: everyone uses it with their own permissions. Whoever gets it shared can only read with it, not create.',
			teilen_hinweis_verwaltung: 'Without ticks nobody sees the agent.', unterbau: 'Engine', unterbau_nc: 'Nextcloud: tools with the permissions of the person asking',
			unterbau_oc: 'OpenClaw agent: works with the assistant’s account', unterbau_oc_hinweis: 'An OpenClaw agent sees everything shared with the assistant’s account, no matter who asks. Only share it with groups that may see that.',
			ziel: 'Agent in the gateway', speichern: 'Save', abbrechen: 'Cancel', loeschen: 'Delete', loeschen_frage: 'Delete the agent “{n}”?',
			f_name_fehlt: 'Please enter a name.', f_name_doppelt: 'This name already exists.', f_name_zeichen: 'The name must not contain @, < or >.',
			f_zu_lang: 'A text is too long.', f_nicht_erlaubt: 'You are not allowed to do that.', f_nicht_eingerichtet: 'The language model for agents is not set up yet.',
			f_ziel: 'Please choose an agent in the gateway.', f_fehler: 'Saving failed.' },
		es: { neu: 'Nuevo agente', bearbeiten: 'Editar agente', aussehen: 'Icono y color', name: 'Nombre', name_hilfe: 'Lo llamas a una conversación con @{n}',
			beschreibung: 'Descripción breve', beschreibung_ph: '¿En qué ayuda el agente?', anweisung: 'Instrucciones',
			anweisung_ph: '¿Qué debe hacer el agente, cómo debe responder, a qué debe prestar atención? Por ejemplo: «Revisas ofertas en busca de errores y datos que faltan. Responde con una lista breve.»',
			werkzeuge: '¿Qué puede hacer el agente?', werkzeuge_hinweis: 'El agente trabaja siempre con los permisos de la persona que habla con él, nunca con más. No puede enviar, compartir ni eliminar nada.',
			w_dateien_lesen: 'Leer archivos', i_dateien_lesen: 'buscar, ver carpetas, leer contenidos',
			w_dateien_anlegen: 'Crear archivos nuevos', i_dateien_anlegen: 'solo en la carpeta «{o}», no sobrescribe nada',
			w_termine_lesen: 'Leer citas', i_termine_lesen: 'todos los calendarios que ve la persona',
			w_termine_anlegen: 'Añadir citas', i_termine_anlegen: 'solo en calendarios propios, sin invitaciones',
			w_kontakte_lesen: 'Leer contactos', i_kontakte_lesen: 'buscar en las libretas de direcciones',
			w_wissen: 'Buscar conocimiento', i_wissen: 'preguntas a todos los archivos que la persona puede leer',
			nicht_da: 'no configurado en este servidor', keine_werkzeuge: 'Sin marcas, el agente solo trabaja con lo que hay en la conversación.',
			teilen: 'Compartir', alle: 'Todas las cuentas', teilen_hinweis: 'Sin marcas solo tú ves el agente. Solo se comparte el agente, nunca tus datos: cada persona lo usa con sus propios permisos. Quien lo recibe compartido solo puede leer con él, no crear.',
			teilen_hinweis_verwaltung: 'Sin marcas nadie ve el agente.', unterbau: 'Motor', unterbau_nc: 'Nextcloud: herramientas con los permisos de quien pregunta',
			unterbau_oc: 'Agente de OpenClaw: trabaja con la cuenta del asistente', unterbau_oc_hinweis: 'Un agente de OpenClaw ve todo lo compartido con la cuenta del asistente, pregunte quien pregunte. Compártelo solo con grupos que puedan verlo.',
			ziel: 'Agente en el gateway', speichern: 'Guardar', abbrechen: 'Cancelar', loeschen: 'Eliminar', loeschen_frage: '¿Eliminar el agente «{n}»?',
			f_name_fehlt: 'Introduce un nombre.', f_name_doppelt: 'Este nombre ya existe.', f_name_zeichen: 'El nombre no puede contener @, < ni >.',
			f_zu_lang: 'Un texto es demasiado largo.', f_nicht_erlaubt: 'No tienes permiso para hacerlo.', f_nicht_eingerichtet: 'El modelo de lenguaje para agentes aún no está configurado.',
			f_ziel: 'Elige un agente del gateway.', f_fehler: 'No se pudo guardar.' },
		fr: { neu: 'Nouvel agent', bearbeiten: "Modifier l'agent", aussehen: 'Icône et couleur', name: 'Nom', name_hilfe: 'Tu le fais entrer dans une conversation avec @{n}',
			beschreibung: 'Description courte', beschreibung_ph: "En quoi l'agent aide-t-il ?", anweisung: 'Instructions',
			anweisung_ph: "Que doit faire l'agent, comment doit-il répondre, à quoi doit-il veiller ? Par exemple : « Tu vérifies les offres pour trouver les erreurs et les informations manquantes. Réponds par une courte liste. »",
			werkzeuge: "Que peut faire l'agent ?", werkzeuge_hinweis: "L'agent travaille toujours avec les droits de la personne qui lui parle, jamais plus. Il ne peut rien envoyer, partager ni supprimer.",
			w_dateien_lesen: 'Lire des fichiers', i_dateien_lesen: 'chercher, parcourir les dossiers, lire les contenus',
			w_dateien_anlegen: 'Créer des fichiers', i_dateien_anlegen: 'uniquement dans le dossier « {o} », n’écrase rien',
			w_termine_lesen: 'Lire les rendez-vous', i_termine_lesen: 'tous les agendas que voit la personne',
			w_termine_anlegen: 'Ajouter des rendez-vous', i_termine_anlegen: 'uniquement dans ses propres agendas, sans invitations',
			w_kontakte_lesen: 'Lire les contacts', i_kontakte_lesen: "chercher dans les carnets d'adresses",
			w_wissen: 'Chercher dans le savoir', i_wissen: 'questions à tous les fichiers que la personne peut lire',
			nicht_da: 'non configuré sur ce serveur', keine_werkzeuge: "Sans coche, l'agent travaille seulement avec ce qui est dans la conversation.",
			teilen: 'Partager', alle: 'Tous les comptes', teilen_hinweis: "Sans coche, toi seul vois l'agent. Seul l'agent est partagé, jamais tes données : chacun l'utilise avec ses propres droits. Qui le reçoit en partage peut seulement lire avec lui, pas créer.",
			teilen_hinweis_verwaltung: "Sans coche, personne ne voit l'agent.", unterbau: 'Moteur', unterbau_nc: 'Nextcloud : outils avec les droits de la personne qui demande',
			unterbau_oc: "Agent OpenClaw : travaille avec le compte de l'assistant", unterbau_oc_hinweis: "Un agent OpenClaw voit tout ce qui est partagé avec le compte de l'assistant, quelle que soit la personne qui demande. À ne partager qu'avec des groupes autorisés à le voir.",
			ziel: 'Agent dans la passerelle', speichern: 'Enregistrer', abbrechen: 'Annuler', loeschen: 'Supprimer', loeschen_frage: "Supprimer l'agent « {n} » ?",
			f_name_fehlt: 'Saisis un nom.', f_name_doppelt: 'Ce nom existe déjà.', f_name_zeichen: 'Le nom ne doit contenir ni @, ni <, ni >.',
			f_zu_lang: 'Un texte est trop long.', f_nicht_erlaubt: "Tu n'as pas le droit de faire cela.", f_nicht_eingerichtet: "Le modèle de langage des agents n'est pas encore configuré.",
			f_ziel: 'Choisis un agent dans la passerelle.', f_fehler: "L'enregistrement a échoué." }
	};
	// Neu in 0.10.0: Schritte, Internet, Dateien ändern, Entwurf der Anweisung, Zusammenfassung
	var TEXTE_NEU = {
		de: { w_dateien_aendern: 'Bestehende Dateien ändern', i_dateien_aendern: 'nur nach deiner Bestätigung im Chat, rückgängig machbar',
			internet: 'Internet', inet_aus: 'Kein Internet', inet_liste: 'Nur bestimmte Seiten', inet_alle: 'Im ganzen Internet suchen und lesen',
			inet_hinweis: 'Nur lesen: keine Formulare, keine Anmeldung, keine Bestellungen. Der Agent öffnet nur Adressen, die er gefunden oder von dir bekommen hat.',
			inet_gesperrt: 'vom Administrator nicht freigegeben', seiten: 'Erlaubte Seiten', seiten_ph: 'eine Adresse je Zeile, zum Beispiel gesetze-im-internet.de',
			seiten_hilfe: 'Unterseiten und Subdomains gehören dazu, höchstens 20 Seiten.', keine_suche: 'Auf diesem Server ist keine Suchmaschine eingerichtet: Der Agent liest nur Seiten, deren Adresse er bekommt.',
			f_seiten_fehlen: 'Bitte mindestens eine erlaubte Seite eintragen.',
			schritt: 'Schritt {a} von {b}', s1_titel: 'Wie soll dein Agent aussehen?', s1_text: 'Wähle ein Symbol und eine Farbe und gib ihm einen Namen.',
			s2_titel: 'Wobei hilft er?', s2_text: 'Beschreib kurz seine Aufgabe. Die Anweisung sagt ihm genauer, wie er arbeiten soll.',
			s3_titel: 'Was darf er?', s3_text: 'Hake nur an, was er für seine Aufgabe braucht. Fehlt ihm später etwas, fragt er im Gespräch nach.',
			s4_titel: 'Fast fertig', s4_text: 'Prüf die Angaben. Ändern kannst du alles auch später.', s4_text_teilen: 'Wer soll ihn außer dir nutzen können? Ändern kannst du alles auch später.',
			weiter: 'Weiter', zurueck: 'Zurück', erstellen: 'Erstellen', beispiele: 'Zum Beispiel:',
			entwurf: 'Anweisung vorschlagen lassen', entwurf_laeuft: 'Schreibt einen Entwurf …', entwurf_fehler: 'Kein Entwurf bekommen. Bitte gleich noch einmal versuchen.',
			entwurf_braucht: 'Gib zuerst einen Namen oder eine Kurzbeschreibung ein.',
			zus_darf: 'Darf', zus_nichts: 'nur mit dem arbeiten, was im Gespräch steht', zus_internet: 'Internet', zus_geteilt: 'Geteilt mit', zus_nur_du: 'nur du', zus_alle: 'allen Konten',
			beispiel: [
				{ titel: 'Angebote prüfen', beschreibung: 'Prüft Angebote auf Fehler und fehlende Angaben',
					anweisung: 'Du prüfst Angebote, die ich dir gebe oder nenne. Achte auf Rechenfehler, fehlende Angaben (Datum, Gültigkeit, Zahlungsziel, Ansprechpartner) und unklare Formulierungen. Antworte mit einer kurzen Liste: zuerst Fehler, dann Hinweise. Erfinde keine Zahlen.' },
				{ titel: 'Texte kürzen', beschreibung: 'Macht Texte kürzer und verständlicher',
					anweisung: 'Du machst Texte kürzer und leichter zu lesen. Behalte alle wichtigen Aussagen und den Ton. Nutze kurze Sätze und einfache Wörter. Zeig zuerst die neue Fassung, danach in einem Satz, was du weggelassen hast.' },
				{ titel: 'Protokoll schreiben', beschreibung: 'Macht aus Notizen ein ordentliches Protokoll',
					anweisung: 'Du machst aus Stichpunkten oder Notizen ein Protokoll mit Datum, Teilnehmenden, Themen, Beschlüssen und Aufgaben (wer, was, bis wann). Frag nach, wenn Angaben fehlen. Leg das Protokoll als Datei an, wenn ich darum bitte.' }
			] },
		en: { w_dateien_aendern: 'Change existing files', i_dateien_aendern: 'only after you confirm in the chat, can be undone',
			internet: 'Internet', inet_aus: 'No internet', inet_liste: 'Only certain sites', inet_alle: 'Search and read the whole web',
			inet_hinweis: 'Read only: no forms, no logins, no orders. The agent only opens addresses it found or got from you.',
			inet_gesperrt: 'not allowed by the administrator', seiten: 'Allowed sites', seiten_ph: 'one address per line, for example legislation.gov.uk',
			seiten_hilfe: 'Subpages and subdomains are included, at most 20 sites.', keine_suche: 'No search engine is set up on this server: the agent only reads pages whose address it gets.',
			f_seiten_fehlen: 'Please enter at least one allowed site.',
			schritt: 'Step {a} of {b}', s1_titel: 'What should your agent look like?', s1_text: 'Choose an icon and a colour and give it a name.',
			s2_titel: 'What does it help with?', s2_text: 'Describe its task briefly. The instructions tell it in more detail how to work.',
			s3_titel: 'What may it do?', s3_text: 'Tick only what it needs for its task. If it lacks something later, it asks in the conversation.',
			s4_titel: 'Almost done', s4_text: 'Check the details. You can change everything later.', s4_text_teilen: 'Who besides you should be able to use it? You can change everything later.',
			weiter: 'Next', zurueck: 'Back', erstellen: 'Create', beispiele: 'For example:',
			entwurf: 'Suggest instructions', entwurf_laeuft: 'Writing a draft …', entwurf_fehler: 'No draft received. Please try again in a moment.',
			entwurf_braucht: 'Enter a name or a short description first.',
			zus_darf: 'May', zus_nichts: 'only work with what is in the conversation', zus_internet: 'Internet', zus_geteilt: 'Shared with', zus_nur_du: 'only you', zus_alle: 'all accounts',
			beispiel: [
				{ titel: 'Check offers', beschreibung: 'Checks offers for mistakes and missing details',
					anweisung: 'You check offers that I give or name to you. Look for calculation errors, missing details (date, validity, payment terms, contact person) and unclear wording. Answer with a short list: first errors, then hints. Never invent figures.' },
				{ titel: 'Shorten texts', beschreibung: 'Makes texts shorter and clearer',
					anweisung: 'You make texts shorter and easier to read. Keep all important statements and the tone. Use short sentences and simple words. Show the new version first, then say in one sentence what you left out.' },
				{ titel: 'Write minutes', beschreibung: 'Turns notes into proper minutes',
					anweisung: 'You turn bullet points or notes into minutes with date, participants, topics, decisions and tasks (who, what, by when). Ask if details are missing. Create the minutes as a file if I ask you to.' }
			] },
		es: { w_dateien_aendern: 'Cambiar archivos existentes', i_dateien_aendern: 'solo tras tu confirmación en el chat, se puede deshacer',
			internet: 'Internet', inet_aus: 'Sin internet', inet_liste: 'Solo ciertos sitios', inet_alle: 'Buscar y leer en todo internet',
			inet_hinweis: 'Solo leer: sin formularios, sin inicios de sesión, sin compras. El agente solo abre direcciones que ha encontrado o que le has dado.',
			inet_gesperrt: 'no permitido por el administrador', seiten: 'Sitios permitidos', seiten_ph: 'una dirección por línea, por ejemplo boe.es',
			seiten_hilfe: 'Incluye subpáginas y subdominios, como máximo 20 sitios.', keine_suche: 'En este servidor no hay buscador configurado: el agente solo lee páginas cuya dirección recibe.',
			f_seiten_fehlen: 'Introduce al menos un sitio permitido.',
			schritt: 'Paso {a} de {b}', s1_titel: '¿Cómo debe ser tu agente?', s1_text: 'Elige un icono y un color y ponle un nombre.',
			s2_titel: '¿En qué ayuda?', s2_text: 'Describe brevemente su tarea. Las instrucciones le dicen con más detalle cómo trabajar.',
			s3_titel: '¿Qué puede hacer?', s3_text: 'Marca solo lo que necesita para su tarea. Si más adelante le falta algo, lo pide en la conversación.',
			s4_titel: 'Casi listo', s4_text: 'Revisa los datos. Puedes cambiarlo todo más adelante.', s4_text_teilen: '¿Quién más debe poder usarlo? Puedes cambiarlo todo más adelante.',
			weiter: 'Siguiente', zurueck: 'Atrás', erstellen: 'Crear', beispiele: 'Por ejemplo:',
			entwurf: 'Proponer instrucciones', entwurf_laeuft: 'Escribiendo un borrador …', entwurf_fehler: 'No llegó ningún borrador. Vuelve a intentarlo en un momento.',
			entwurf_braucht: 'Introduce primero un nombre o una descripción breve.',
			zus_darf: 'Puede', zus_nichts: 'solo trabajar con lo que hay en la conversación', zus_internet: 'Internet', zus_geteilt: 'Compartido con', zus_nur_du: 'solo tú', zus_alle: 'todas las cuentas',
			beispiel: [
				{ titel: 'Revisar ofertas', beschreibung: 'Revisa ofertas en busca de errores y datos que faltan',
					anweisung: 'Revisas las ofertas que te doy o te nombro. Fíjate en errores de cálculo, datos que faltan (fecha, validez, plazo de pago, persona de contacto) y frases poco claras. Responde con una lista breve: primero los errores, luego las observaciones. No inventes cifras.' },
				{ titel: 'Acortar textos', beschreibung: 'Hace los textos más cortos y claros',
					anweisung: 'Haces los textos más cortos y fáciles de leer. Conserva todas las ideas importantes y el tono. Usa frases cortas y palabras sencillas. Muestra primero la nueva versión y después di en una frase qué has quitado.' },
				{ titel: 'Redactar actas', beschreibung: 'Convierte notas en un acta ordenada',
					anweisung: 'Conviertes apuntes o notas en un acta con fecha, participantes, temas, acuerdos y tareas (quién, qué, para cuándo). Pregunta si faltan datos. Crea el acta como archivo si te lo pido.' }
			] },
		fr: { w_dateien_aendern: 'Modifier des fichiers existants', i_dateien_aendern: 'seulement après ta confirmation dans le chat, annulable',
			internet: 'Internet', inet_aus: "Pas d'internet", inet_liste: 'Seulement certains sites', inet_alle: 'Chercher et lire sur tout internet',
			inet_hinweis: "Lecture seule : pas de formulaires, pas de connexion, pas de commandes. L'agent ouvre seulement des adresses qu'il a trouvées ou que tu lui as données.",
			inet_gesperrt: "non autorisé par l'administrateur", seiten: 'Sites autorisés', seiten_ph: 'une adresse par ligne, par exemple legifrance.gouv.fr',
			seiten_hilfe: 'Les sous-pages et sous-domaines sont inclus, 20 sites au maximum.', keine_suche: "Aucun moteur de recherche n'est configuré sur ce serveur : l'agent lit seulement les pages dont il reçoit l'adresse.",
			f_seiten_fehlen: 'Saisis au moins un site autorisé.',
			schritt: 'Étape {a} sur {b}', s1_titel: 'À quoi doit ressembler ton agent ?', s1_text: 'Choisis une icône et une couleur, et donne-lui un nom.',
			s2_titel: 'À quoi sert-il ?', s2_text: 'Décris brièvement sa tâche. Les instructions lui disent plus précisément comment travailler.',
			s3_titel: 'Que peut-il faire ?', s3_text: "Coche seulement ce dont il a besoin pour sa tâche. S'il lui manque quelque chose plus tard, il le demande dans la conversation.",
			s4_titel: 'Presque terminé', s4_text: 'Vérifie les informations. Tu pourras tout modifier plus tard.', s4_text_teilen: "Qui d'autre que toi doit pouvoir l'utiliser ? Tu pourras tout modifier plus tard.",
			weiter: 'Suivant', zurueck: 'Retour', erstellen: 'Créer', beispiele: 'Par exemple :',
			entwurf: 'Proposer des instructions', entwurf_laeuft: 'Rédige un brouillon …', entwurf_fehler: "Pas de brouillon reçu. Réessaie dans un instant.",
			entwurf_braucht: "Saisis d'abord un nom ou une description courte.",
			zus_darf: 'Peut', zus_nichts: 'travailler seulement avec ce qui est dans la conversation', zus_internet: 'Internet', zus_geteilt: 'Partagé avec', zus_nur_du: 'toi seul', zus_alle: 'tous les comptes',
			beispiel: [
				{ titel: 'Vérifier des offres', beschreibung: 'Vérifie les offres pour trouver les erreurs et les informations manquantes',
					anweisung: "Tu vérifies les offres que je te donne ou que je te nomme. Cherche les erreurs de calcul, les informations manquantes (date, validité, délai de paiement, interlocuteur) et les formulations floues. Réponds par une courte liste : d'abord les erreurs, puis les remarques. N'invente aucun chiffre." },
				{ titel: 'Raccourcir des textes', beschreibung: 'Rend les textes plus courts et plus clairs',
					anweisung: "Tu rends les textes plus courts et plus faciles à lire. Garde toutes les informations importantes et le ton. Utilise des phrases courtes et des mots simples. Montre d'abord la nouvelle version, puis dis en une phrase ce que tu as enlevé." },
				{ titel: 'Rédiger un compte rendu', beschreibung: 'Transforme des notes en compte rendu propre',
					anweisung: "Tu transformes des notes en compte rendu avec date, participants, sujets, décisions et tâches (qui, quoi, pour quand). Demande s'il manque des informations. Crée le compte rendu sous forme de fichier si je te le demande." }
			] }
	};
	Object.keys(TEXTE_NEU).forEach(function (l) { Object.keys(TEXTE_NEU[l]).forEach(function (k) { TEXTE[l][k] = TEXTE_NEU[l][k]; }); });

	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	function t(k) {
		var tab = TEXTE[SPRACHE] || TEXTE.de;
		return tab[k] !== undefined ? tab[k] : (TEXTE.de[k] !== undefined ? TEXTE.de[k] : k);
	}
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}
	function hilfe(thema, beschriftung) {
		return window.HeimstartErklaerung ? window.HeimstartErklaerung.knopf(thema, beschriftung) : null;
	}

	var SYMBOLE = ['🤖', '✍️', '📅', '🔎', '🌍', '💡', '📊', '📋', '🧾', '📣', '🛠️', '📚', '💬', '🎯', '⚖️', '🧮', '🗂️', '🎨', '🧭', '☕'];
	var FARBEN = ['blau', 'gruen', 'orange', 'rot', 'lila', 'tuerkis', 'gelb', 'grau'];
	var GRUPPEN_REIHE = ['dateien_lesen', 'dateien_anlegen', 'dateien_aendern', 'termine_lesen', 'termine_anlegen', 'kontakte_lesen', 'wissen'];
	var STUFEN = ['aus', 'liste', 'alle'];

	/** Rundes Symbol eines Agenten (Emoji auf Farbe; der Assistent mit Funken auf Verlauf) */
	function symbol(agent, groesse) {
		var s = el('span', 'hs-ag-symbol hs-ag-' + (groesse || 'mittel') + ' hs-ag-farbe-' + ((agent && agent.farbe) || 'blau'));
		s.setAttribute('aria-hidden', 'true');
		var zeichen = agent && agent.symbol ? agent.symbol : (agent && agent.id === 0 ? '✦' : String((agent && agent.name) || '?').charAt(0).toUpperCase());
		s.textContent = zeichen;
		return s;
	}

	/** Die Seiten-Liste aus dem Textfeld: eine je Zeile (auch Kommas und Leerzeichen trennen) */
	function seitenAus(text) {
		return String(text || '').split(/[\s,;]+/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 20);
	}

	/**
	 * Das Formular in einen Behälter zeichnen.
	 *
	 * o.agent         der Agent (null: neu)
	 * o.werkzeuge     [{ id, verfuegbar }] erlaubte Werkzeug-Gruppen
	 * o.gruppen       [{ id, name }] zum Teilen (leer: kein Teilen)
	 * o.verwaltung    true auf der Verwaltungsseite: „Alle Konten“, Unterbau OpenClaw, Text für vorgefertigte, alle Internet-Stufen
	 * o.openclaw      { verbunden, ziele: ['openclaw/default', …] } (nur Verwaltung)
	 * o.ordner        Name des Ordners, in dem Agenten Dateien anlegen
	 * o.schritte      true: ein neuer Agent entsteht Schritt für Schritt (Chat)
	 * o.internetMax   höchste Internet-Stufe für eigene Agenten ('aus', 'liste', 'alle')
	 * o.suche         gibt es eine Suchmaschine?
	 * o.namen         Namen, die es schon gibt (klein geschrieben), für die Prüfung im ersten Schritt
	 * o.entwurf(d)    → Promise mit einem Entwurf der Anweisung (optional)
	 * o.speichern(d)  → Promise; bei Fehler reject mit Fehlercode (name_doppelt …)
	 * o.loeschen()    → Promise (nur bei bestehendem Agenten)
	 * o.schliessen()  Abbrechen
	 */
	function oeffnen(behaelter, o) {
		var a = o.agent || null;
		var schritte = !!o.schritte && !a;
		var max = o.verwaltung ? 'alle' : (o.internetMax || 'aus');
		var stand = {
			symbol: a ? a.symbol || '' : SYMBOLE[0],
			farbe: a ? a.farbe || 'blau' : FARBEN[Math.floor(Math.random() * FARBEN.length)],
			// Neue Agenten dürfen von Anfang an Dokumente lesen und Änderungen vorschlagen (0.12.0, Matthias: Zugriff ist die Vorgabe)
			werkzeuge: a ? (a.werkzeuge || []).slice() : ['dateien_lesen', 'dateien_aendern'].filter(function (g) {
				return (o.werkzeuge || []).some(function (w) { return w.id === g; });
			}),
			alle: !!(a && a.freigabe && a.freigabe.alle),
			gruppen: a && a.freigabe ? (a.freigabe.gruppen || []).slice() : [],
			motor: a ? a.motor || 'nextcloud' : 'nextcloud',
			ziel: a ? a.ziel || '' : '',
			internet: a ? a.internet || 'aus' : 'aus'
		};
		if (!a && o.verwaltung) { stand.alle = true; }
		behaelter.textContent = '';
		var form = el('form', 'hs-ag-form' + (schritte ? ' ist-schritte' : ''));
		form.noValidate = true;

		// Fortschritt (nur Schritte)
		var fortschritt = null, fortschrittText = null, punkte = [];
		if (schritte) {
			fortschritt = el('div', 'hs-ag-fortschritt');
			var reihe = el('div', 'hs-ag-punkte');
			reihe.setAttribute('aria-hidden', 'true');
			for (var i = 0; i < 4; i++) { var p = el('span', 'hs-ag-punkt'); punkte.push(p); reihe.appendChild(p); }
			fortschritt.appendChild(reihe);
			fortschrittText = el('span', 'hs-ag-schritt-zahl');
			fortschritt.appendChild(fortschrittText);
			form.appendChild(fortschritt);
		}
		var teile = [];
		function abschnitt(id, titel, text) {
			var s = el('section', 'hs-ag-abschnitt');
			s.dataset.schritt = id;
			var kopfZeile = null, textEl = null;
			if (schritte) {
				kopfZeile = el('h3', 'hs-ag-schritt-titel', titel);
				kopfZeile.tabIndex = -1;
				s.appendChild(kopfZeile);
				if (text) { textEl = el('p', 'hs-ag-hinweis hs-ag-schritt-text', text); s.appendChild(textEl); }
			}
			form.appendChild(s);
			teile.push({ id: id, el: s, kopf: kopfZeile, text: textEl });
			return s;
		}

		// ---------- 1. Aussehen und Name ----------
		var s1 = abschnitt('aussehen', t('s1_titel'), t('s1_text'));
		var kopf = el('div', 'hs-ag-kopf');
		var vorschau = el('span', 'hs-ag-vorschau');
		kopf.appendChild(vorschau);
		var nameFeld = el('label', 'hs-ag-feld hs-ag-feld-name');
		nameFeld.appendChild(el('span', 'hs-ag-feldname', t('name')));
		var name = el('input');
		name.type = 'text';
		name.maxLength = 40;
		name.required = true;
		name.value = a ? a.name : '';
		name.autocomplete = 'off';
		nameFeld.appendChild(name);
		var nameHilfe = el('span', 'hs-ag-hilfe');
		nameFeld.appendChild(nameHilfe);
		kopf.appendChild(nameFeld);
		s1.appendChild(kopf);
		function vorschauZeichnen() {
			vorschau.textContent = '';
			vorschau.appendChild(symbol({ symbol: stand.symbol, farbe: stand.farbe, name: name.value }, 'gross'));
			nameHilfe.textContent = name.value.trim() ? t('name_hilfe').replace('{n}', name.value.trim()) : '';
		}
		name.addEventListener('input', vorschauZeichnen);

		var aussehen = el('fieldset', 'hs-ag-block');
		aussehen.appendChild(el('legend', 'hs-ag-feldname', t('aussehen')));
		var symbole = el('div', 'hs-ag-symbole');
		symbole.setAttribute('role', 'radiogroup');
		symbole.setAttribute('aria-label', t('aussehen'));
		SYMBOLE.forEach(function (z) {
			var b = el('button', 'hs-ag-symbolwahl', z);
			b.type = 'button';
			b.setAttribute('role', 'radio');
			b.addEventListener('click', function () { stand.symbol = z; wahlZeichnen(); });
			b.dataset.wert = z;
			symbole.appendChild(b);
		});
		aussehen.appendChild(symbole);
		var farben = el('div', 'hs-ag-farben');
		farben.setAttribute('role', 'radiogroup');
		FARBEN.forEach(function (f) {
			var b = el('button', 'hs-ag-farbwahl hs-ag-farbe-' + f);
			b.type = 'button';
			b.setAttribute('role', 'radio');
			b.setAttribute('aria-label', f);
			b.dataset.wert = f;
			b.addEventListener('click', function () { stand.farbe = f; wahlZeichnen(); });
			farben.appendChild(b);
		});
		aussehen.appendChild(farben);
		s1.appendChild(aussehen);
		function wahlZeichnen() {
			Array.prototype.forEach.call(symbole.children, function (b) { var an = b.dataset.wert === stand.symbol; b.classList.toggle('ist-gewaehlt', an); b.setAttribute('aria-checked', an ? 'true' : 'false'); });
			Array.prototype.forEach.call(farben.children, function (b) { var an = b.dataset.wert === stand.farbe; b.classList.toggle('ist-gewaehlt', an); b.setAttribute('aria-checked', an ? 'true' : 'false'); });
			vorschauZeichnen();
		}

		// ---------- 2. Aufgabe ----------
		var s2 = abschnitt('aufgabe', t('s2_titel'), t('s2_text'));
		var bFeld = el('label', 'hs-ag-feld');
		bFeld.appendChild(el('span', 'hs-ag-feldname', t('beschreibung')));
		var beschreibung = el('input');
		beschreibung.type = 'text';
		beschreibung.maxLength = 200;
		beschreibung.placeholder = t('beschreibung_ph');
		beschreibung.value = a ? a.beschreibung || '' : '';
		bFeld.appendChild(beschreibung);
		s2.appendChild(bFeld);

		// Unterbau (nur Verwaltung, nur wenn das Gateway verbunden ist)
		var zielWahl = null;
		if (o.verwaltung && o.openclaw && o.openclaw.verbunden) {
			var ocBereich = el('fieldset', 'hs-ag-block');
			ocBereich.appendChild(el('legend', 'hs-ag-feldname', t('unterbau')));
			[['nextcloud', t('unterbau_nc')], ['openclaw', t('unterbau_oc')]].forEach(function (p) {
				var z = el('label', 'hs-ag-wahl');
				var r = el('input');
				r.type = 'radio';
				r.name = 'hs-ag-motor';
				r.value = p[0];
				r.checked = stand.motor === p[0];
				r.addEventListener('change', function () { stand.motor = p[0]; motorZeichnen(); });
				z.appendChild(r);
				z.appendChild(el('span', '', p[1]));
				ocBereich.appendChild(z);
			});
			var zFeld = el('label', 'hs-ag-feld hs-ag-ziel');
			zFeld.appendChild(el('span', 'hs-ag-feldname', t('ziel')));
			zielWahl = el('select');
			var ziele = (o.openclaw.ziele || []).slice();
			if (stand.ziel && ziele.indexOf(stand.ziel) < 0) { ziele.unshift(stand.ziel); }
			ziele.forEach(function (z) { var op = el('option', '', z); op.value = z; zielWahl.appendChild(op); });
			zielWahl.value = stand.ziel || ziele[0] || '';
			zFeld.appendChild(zielWahl);
			ocBereich.appendChild(zFeld);
			ocBereich.appendChild(el('p', 'hs-ag-hinweis hs-ag-warnung hs-ag-nur-oc', t('unterbau_oc_hinweis')));
			s2.appendChild(ocBereich);
		}

		var anweisung = el('textarea');
		// Beispiele zum Anklicken (nur beim Anlegen in Schritten): füllen Kurzbeschreibung und Anweisung, solange man nichts Eigenes geschrieben hat
		if (schritte) {
			var beispiele = el('div', 'hs-ag-beispiele');
			beispiele.appendChild(el('span', 'hs-ag-beispiele-titel', t('beispiele')));
			var gesetzt = { b: '', a: '' };
			(t('beispiel') || []).forEach(function (bsp) {
				var b = el('button', 'hs-ag-beispiel', bsp.titel);
				b.type = 'button';
				b.addEventListener('click', function () {
					var eigenB = beschreibung.value.trim() && beschreibung.value !== gesetzt.b;
					var eigenA = anweisung.value.trim() && anweisung.value !== gesetzt.a;
					if (!eigenB) { beschreibung.value = bsp.beschreibung; gesetzt.b = bsp.beschreibung; }
					if (!eigenA) { anweisung.value = bsp.anweisung; gesetzt.a = bsp.anweisung; }
					if (!name.value.trim()) { name.value = bsp.titel; vorschauZeichnen(); }
				});
				beispiele.appendChild(b);
			});
			s2.appendChild(beispiele);
		}

		var aFeld = el('div', 'hs-ag-feld hs-ag-nur-nc');
		var aKopf = el('div', 'hs-ag-feldkopf');
		var aLabel = el('label', 'hs-ag-feldname', t('anweisung'));
		aLabel.htmlFor = anweisung.id = 'hs-ag-anweisung-' + Math.random().toString(36).slice(2, 8);
		aKopf.appendChild(aLabel);
		var entwurfKnopf = null;
		if (o.entwurf) {
			entwurfKnopf = el('button', 'hs-ag-entwurf', t('entwurf'));
			entwurfKnopf.type = 'button';
			aKopf.appendChild(entwurfKnopf);
		}
		aFeld.appendChild(aKopf);
		anweisung.rows = 6;
		anweisung.maxLength = 8000;
		anweisung.placeholder = t('anweisung_ph');
		anweisung.value = a ? a.anweisung || '' : '';
		aFeld.appendChild(anweisung);
		s2.appendChild(aFeld);
		if (entwurfKnopf) {
			entwurfKnopf.addEventListener('click', function () {
				meldung.textContent = '';
				if (!name.value.trim() && !beschreibung.value.trim()) { meldung.textContent = t('entwurf_braucht'); return; }
				entwurfKnopf.disabled = true;
				entwurfKnopf.textContent = t('entwurf_laeuft');
				o.entwurf({ name: name.value.trim(), beschreibung: beschreibung.value.trim(), anweisung: anweisung.value.trim(), werkzeuge: stand.werkzeuge.slice(), sprache: SPRACHE })
					.then(function (text) { anweisung.value = text; anweisung.focus({ preventScroll: true }); }, function () { meldung.textContent = t('entwurf_fehler'); })
					.then(function () { entwurfKnopf.disabled = false; entwurfKnopf.textContent = t('entwurf'); });
			});
		}

		// ---------- 3. Rechte: Werkzeuge und Internet ----------
		var s3 = abschnitt('rechte', t('s3_titel'), t('s3_text'));
		var wBlock = el('fieldset', 'hs-ag-block hs-ag-nur-nc');
		var wLegende = el('legend', 'hs-ag-feldname hs-ag-legende');
		wLegende.appendChild(el('span', '', t('werkzeuge')));
		var hg = hilfe('grundsatz', t('werkzeuge'));
		if (hg) { wLegende.appendChild(hg); }
		wBlock.appendChild(wLegende);
		wBlock.appendChild(el('p', 'hs-ag-hinweis', t('werkzeuge_hinweis')));
		var erlaubt = {};
		(o.werkzeuge || []).forEach(function (w) { erlaubt[w.id] = w; });
		GRUPPEN_REIHE.forEach(function (g) {
			var w = erlaubt[g];
			if (!w && stand.werkzeuge.indexOf(g) < 0) { return; }
			var zeile = el('div', 'hs-ag-wahlzeile');
			var z = el('label', 'hs-ag-wahl' + (w && w.verfuegbar === false ? ' ist-aus' : ''));
			var box = el('input');
			box.type = 'checkbox';
			box.checked = stand.werkzeuge.indexOf(g) >= 0;
			box.disabled = !w;
			box.addEventListener('change', function () {
				stand.werkzeuge = stand.werkzeuge.filter(function (x) { return x !== g; });
				if (box.checked) { stand.werkzeuge.push(g); }
			});
			z.appendChild(box);
			var text = el('span', 'hs-ag-wahltext');
			text.appendChild(el('span', 'hs-ag-wahlname', t('w_' + g)));
			var info = t('i_' + g).replace('{o}', o.ordner || '');
			if (w && w.verfuegbar === false) { info = t('nicht_da'); }
			text.appendChild(el('span', 'hs-ag-wahlinfo', info));
			z.appendChild(text);
			zeile.appendChild(z);
			var h = hilfe(g, t('w_' + g));
			if (h) { zeile.appendChild(h); }
			wBlock.appendChild(zeile);
		});
		wBlock.appendChild(el('p', 'hs-ag-hinweis', t('keine_werkzeuge')));
		s3.appendChild(wBlock);

		// Internet: nur, wenn der Administrator es für eigene Agenten erlaubt (oder auf der Verwaltungsseite, oder wenn der Agent es schon hat)
		var seitenFeld = null, seitenBox = null, sucheHinweis = null, stufenBoxen = {};
		if (max !== 'aus' || stand.internet !== 'aus') {
			var iBlock = el('fieldset', 'hs-ag-block hs-ag-nur-nc');
			var iLegende = el('legend', 'hs-ag-feldname hs-ag-legende');
			iLegende.appendChild(el('span', '', t('internet')));
			var hi = hilfe('internet', t('internet'));
			if (hi) { iLegende.appendChild(hi); }
			iBlock.appendChild(iLegende);
			var name_ = 'hs-ag-internet-' + Math.random().toString(36).slice(2, 8);
			STUFEN.forEach(function (st) {
				var gesperrt = STUFEN.indexOf(st) > STUFEN.indexOf(max);
				var z = el('label', 'hs-ag-wahl' + (gesperrt ? ' ist-aus' : ''));
				var r = el('input');
				r.type = 'radio';
				r.name = name_;
				r.value = st;
				r.checked = stand.internet === st;
				r.disabled = gesperrt;
				r.addEventListener('change', function () { if (r.checked) { stand.internet = st; internetZeichnen(); } });
				stufenBoxen[st] = r;
				z.appendChild(r);
				var tx = el('span', 'hs-ag-wahltext');
				tx.appendChild(el('span', 'hs-ag-wahlname', t('inet_' + st)));
				if (gesperrt) { tx.appendChild(el('span', 'hs-ag-wahlinfo', t('inet_gesperrt'))); }
				z.appendChild(tx);
				iBlock.appendChild(z);
			});
			seitenBox = el('div', 'hs-ag-feld hs-ag-seiten');
			var sLabel = el('label', 'hs-ag-feldname', t('seiten'));
			seitenFeld = el('textarea');
			seitenFeld.rows = 3;
			seitenFeld.placeholder = t('seiten_ph');
			seitenFeld.value = a && a.seiten ? a.seiten.join('\n') : '';
			sLabel.htmlFor = seitenFeld.id = name_ + '-seiten';
			seitenBox.appendChild(sLabel);
			seitenBox.appendChild(seitenFeld);
			seitenBox.appendChild(el('span', 'hs-ag-hilfe', t('seiten_hilfe')));
			iBlock.appendChild(seitenBox);
			iBlock.appendChild(el('p', 'hs-ag-hinweis', t('inet_hinweis')));
			if (!o.suche) { sucheHinweis = el('p', 'hs-ag-hinweis hs-ag-warnung', t('keine_suche')); iBlock.appendChild(sucheHinweis); }
			s3.appendChild(iBlock);
		}
		function internetZeichnen() {
			if (seitenBox) { seitenBox.hidden = stand.internet !== 'liste'; }
			if (sucheHinweis) { sucheHinweis.hidden = stand.internet === 'aus'; }
		}

		// ---------- 4. Teilen (und beim Anlegen: Zusammenfassung) ----------
		var gruppen = o.gruppen || [];
		var mitTeilen = gruppen.length > 0 || !!o.verwaltung;
		var s4 = abschnitt('teilen', t('s4_titel'), mitTeilen ? t('s4_text_teilen') : t('s4_text'));
		if (mitTeilen) {
			var tBlock = el('fieldset', 'hs-ag-block');
			var tLegende = el('legend', 'hs-ag-feldname hs-ag-legende');
			tLegende.appendChild(el('span', '', t('teilen')));
			var ht = hilfe('teilen', t('teilen'));
			if (ht) { tLegende.appendChild(ht); }
			tBlock.appendChild(tLegende);
			var liste = el('div', 'hs-ag-gruppen');
			var haken = function (beschriftung, an, aendern, klasse) {
				var z = el('label', 'hs-ag-gruppe' + (klasse ? ' ' + klasse : ''));
				var box = el('input');
				box.type = 'checkbox';
				box.checked = an;
				box.addEventListener('change', function () { aendern(box.checked); });
				z.appendChild(box);
				z.appendChild(el('span', '', beschriftung));
				liste.appendChild(z);
				return box;
			};
			if (o.verwaltung) { haken(t('alle'), stand.alle, function (an) { stand.alle = an; }, 'hs-ag-gruppe-alle'); }
			gruppen.forEach(function (g) {
				haken(g.name, stand.gruppen.indexOf(g.id) >= 0, function (an) {
					stand.gruppen = stand.gruppen.filter(function (x) { return x !== g.id; });
					if (an) { stand.gruppen.push(g.id); }
				});
			});
			tBlock.appendChild(liste);
			tBlock.appendChild(el('p', 'hs-ag-hinweis', o.verwaltung ? t('teilen_hinweis_verwaltung') : t('teilen_hinweis')));
			s4.appendChild(tBlock);
		}
		var zusammenfassung = null;
		if (schritte) {
			zusammenfassung = el('div', 'hs-ag-zusammenfassung');
			s4.appendChild(zusammenfassung);
		}
		function zusammenfassungZeichnen() {
			if (!zusammenfassung) { return; }
			zusammenfassung.textContent = '';
			var k = el('div', 'hs-ag-zus-kopf');
			k.appendChild(symbol({ symbol: stand.symbol, farbe: stand.farbe, name: name.value }, 'mittel'));
			var kt = el('div', 'hs-ag-zus-name');
			kt.appendChild(el('strong', '', name.value.trim()));
			if (beschreibung.value.trim()) { kt.appendChild(el('span', '', beschreibung.value.trim())); }
			k.appendChild(kt);
			zusammenfassung.appendChild(k);
			var dl = el('dl', 'hs-ag-zus-liste');
			function eintrag(titel, wert) { dl.appendChild(el('dt', '', titel)); dl.appendChild(el('dd', '', wert)); }
			var darf = GRUPPEN_REIHE.filter(function (g) { return stand.werkzeuge.indexOf(g) >= 0 && erlaubt[g]; }).map(function (g) { return t('w_' + g); });
			eintrag(t('zus_darf'), darf.length ? darf.join(', ') : t('zus_nichts'));
			if (seitenBox) {
				eintrag(t('zus_internet'), t('inet_' + stand.internet) + (stand.internet === 'liste' ? ': ' + seitenAus(seitenFeld.value).join(', ') : ''));
			}
			if (mitTeilen) {
				var mit = gruppen.filter(function (g) { return stand.gruppen.indexOf(g.id) >= 0; }).map(function (g) { return g.name; });
				eintrag(t('zus_geteilt'), stand.alle ? t('zus_alle') : (mit.length ? mit.join(', ') : t('zus_nur_du')));
			}
			zusammenfassung.appendChild(dl);
		}

		// ---------- Knöpfe ----------
		var meldung = el('p', 'hs-ag-meldung');
		meldung.setAttribute('role', 'alert');
		form.appendChild(meldung);
		var knoepfe = el('div', 'hs-ag-knoepfe');
		var zurueckKnopf = null;
		if (schritte) {
			zurueckKnopf = el('button', 'hs-ag-knopf', t('zurueck'));
			zurueckKnopf.type = 'button';
			zurueckKnopf.addEventListener('click', function () { zeigeSchritt(schritt - 1, true); });
		}
		var speichern = el('button', 'hs-ag-knopf hs-ag-primaer', t('speichern'));
		speichern.type = 'submit';
		var abbrechen = el('button', 'hs-ag-knopf', t('abbrechen'));
		abbrechen.type = 'button';
		abbrechen.addEventListener('click', function () { if (o.schliessen) { o.schliessen(); } });
		if (zurueckKnopf) { knoepfe.appendChild(zurueckKnopf); }
		knoepfe.appendChild(speichern);
		knoepfe.appendChild(abbrechen);
		if (a && o.loeschen) {
			var weg = el('button', 'hs-ag-knopf hs-ag-gefahr', t('loeschen'));
			weg.type = 'button';
			var bestaetigt = false;
			weg.addEventListener('click', function () {
				if (!bestaetigt) { bestaetigt = true; weg.textContent = t('loeschen_frage').replace('{n}', a.name); weg.classList.add('ist-scharf'); return; }
				weg.disabled = true;
				o.loeschen().catch(function () { weg.disabled = false; meldung.textContent = t('f_fehler'); });
			});
			knoepfe.appendChild(weg);
		}
		form.appendChild(knoepfe);

		function motorZeichnen() {
			form.classList.toggle('ist-openclaw', stand.motor === 'openclaw');
		}

		// ---------- Prüfen, Schritte, Speichern ----------
		function nameFehler() {
			var n = name.value.trim();
			if (!n) { return t('f_name_fehlt'); }
			if (/[@<>]/.test(n)) { return t('f_name_zeichen'); }
			var eigener = a ? String(a.name).toLowerCase() : null;
			if ((o.namen || []).indexOf(n.toLowerCase()) >= 0 && n.toLowerCase() !== eigener) { return t('f_name_doppelt'); }
			return '';
		}
		function rechteFehler() {
			if (stand.internet === 'liste' && seitenFeld && !seitenAus(seitenFeld.value).length && stand.motor !== 'openclaw') { return t('f_seiten_fehlen'); }
			return '';
		}
		var schritt = 0;
		function zeigeSchritt(n, fokus) {
			schritt = Math.max(0, Math.min(teile.length - 1, n));
			teile.forEach(function (x, i) { x.el.hidden = i !== schritt; });
			punkte.forEach(function (p, i) { p.classList.toggle('ist-an', i <= schritt); });
			fortschrittText.textContent = t('schritt').replace('{a}', schritt + 1).replace('{b}', teile.length);
			zurueckKnopf.hidden = schritt === 0;
			speichern.textContent = schritt === teile.length - 1 ? t('erstellen') : t('weiter');
			meldung.textContent = '';
			if (schritt === teile.length - 1) { zusammenfassungZeichnen(); }
			if (fokus) {
				var ziel = schritt === 0 ? name : teile[schritt].kopf;
				if (ziel) { ziel.focus({ preventScroll: true }); }
				if (behaelter.scrollTo) { behaelter.scrollTop = 0; }
			}
		}

		form.addEventListener('submit', function (e) {
			e.preventDefault();
			meldung.textContent = '';
			if (schritte && schritt < teile.length - 1) {
				var f = teile[schritt].id === 'aussehen' ? nameFehler() : (teile[schritt].id === 'rechte' ? rechteFehler() : '');
				if (f) { meldung.textContent = f; if (teile[schritt].id === 'aussehen') { name.focus(); } return; }
				zeigeSchritt(schritt + 1, true);
				return;
			}
			var daten = {
				name: name.value.trim(), symbol: stand.symbol, farbe: stand.farbe, beschreibung: beschreibung.value.trim(),
				anweisung: anweisung.value.trim(), werkzeuge: stand.werkzeuge.slice(),
				internet: seitenFeld ? stand.internet : (a ? a.internet || 'aus' : 'aus'),
				seiten: seitenFeld ? seitenAus(seitenFeld.value) : (a && a.seiten ? a.seiten : []),
				freigabe: { alle: stand.alle, gruppen: stand.gruppen.slice() },
				motor: stand.motor, ziel: zielWahl ? zielWahl.value : '', vorgefertigt: !!o.verwaltung
			};
			var fehler = nameFehler();
			if (fehler) {
				meldung.textContent = fehler;
				if (schritte) { zeigeSchritt(0, true); meldung.textContent = fehler; } else { name.focus(); }
				return;
			}
			fehler = rechteFehler();
			if (fehler) { meldung.textContent = fehler; if (seitenFeld) { seitenFeld.focus(); } return; }
			if (daten.motor === 'openclaw' && !daten.ziel) { meldung.textContent = t('f_ziel'); return; }
			speichern.disabled = true;
			o.speichern(daten).then(function () { speichern.disabled = false; }, function (code) {
				speichern.disabled = false;
				var text = t('f_' + (code || 'fehler'));
				meldung.textContent = text === 'f_' + code ? t('f_fehler') : text;
				if (schritte && (code === 'name_doppelt' || code === 'name_zeichen' || code === 'name_fehlt')) { zeigeSchritt(0, true); meldung.textContent = text; }
			});
		});

		wahlZeichnen();
		motorZeichnen();
		internetZeichnen();
		if (schritte) { zeigeSchritt(0, false); }
		behaelter.appendChild(form);
		setTimeout(function () { if (!a) { name.focus({ preventScroll: true }); } }, 30);
		return { element: form };
	}

	window.HeimstartAgentEditor = {
		oeffnen: oeffnen, symbol: symbol, titel: function (neu) { return t(neu ? 'neu' : 'bearbeiten'); }, text: t,
		/** Name eines Rechts (Werkzeug-Gruppe oder 'internet') für Karten und Details im Chat */
		rechtName: function (g) { return g === 'internet' ? t('inet_alle') : t('w_' + g); },
		stufeName: function (s) { return t('inet_' + s); }
	};
})();
