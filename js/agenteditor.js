/*
 * Formular für einen Agenten (18.12.2026): im Chat-Fenster für eigene Agenten (chat.js) und auf der Verwaltungsseite für vorgefertigte
 * (verwaltung.js). Dazu das runde Symbol eines Agenten, das beide Seiten zeigen. Texte de, en, es, fr nach der Sprache der Seite.
 *
 * Grundsatz, den das Formular erklärt: Ein Agent arbeitet immer mit den Rechten der Person, die gerade mit ihm spricht, nie mit mehr.
 * Geteilt wird nur der Agent (Name, Anweisung, Werkzeuge), nie Daten.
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

	var SYMBOLE = ['🤖', '✍️', '📅', '🔎', '🌍', '💡', '📊', '📋', '🧾', '📣', '🛠️', '📚', '💬', '🎯', '⚖️', '🧮', '🗂️', '🎨', '🧭', '☕'];
	var FARBEN = ['blau', 'gruen', 'orange', 'rot', 'lila', 'tuerkis', 'gelb', 'grau'];
	var GRUPPEN_REIHE = ['dateien_lesen', 'dateien_anlegen', 'termine_lesen', 'termine_anlegen', 'kontakte_lesen', 'wissen'];

	/** Rundes Symbol eines Agenten (Emoji auf Farbe; der Assistent mit Funken auf Verlauf) */
	function symbol(agent, groesse) {
		var s = el('span', 'hs-ag-symbol hs-ag-' + (groesse || 'mittel') + ' hs-ag-farbe-' + ((agent && agent.farbe) || 'blau'));
		s.setAttribute('aria-hidden', 'true');
		var zeichen = agent && agent.symbol ? agent.symbol : (agent && agent.id === 0 ? '✦' : String((agent && agent.name) || '?').charAt(0).toUpperCase());
		s.textContent = zeichen;
		return s;
	}

	/**
	 * Das Formular in einen Behälter zeichnen.
	 *
	 * o.agent         der Agent (null: neu)
	 * o.werkzeuge     [{ id, verfuegbar }] erlaubte Werkzeug-Gruppen
	 * o.gruppen       [{ id, name }] zum Teilen (leer: kein Teilen)
	 * o.verwaltung    true auf der Verwaltungsseite: „Alle Konten“, Unterbau OpenClaw, Text für vorgefertigte
	 * o.openclaw      { verbunden, ziele: ['openclaw/default', …] } (nur Verwaltung)
	 * o.ordner        Name des Ordners, in dem Agenten Dateien anlegen
	 * o.speichern(d)  → Promise; bei Fehler reject mit Fehlercode (name_doppelt …)
	 * o.loeschen()    → Promise (nur bei bestehendem Agenten)
	 * o.schliessen()  Abbrechen
	 */
	function oeffnen(behaelter, o) {
		var a = o.agent || null;
		var stand = {
			symbol: a ? a.symbol || '' : SYMBOLE[0],
			farbe: a ? a.farbe || 'blau' : FARBEN[Math.floor(Math.random() * FARBEN.length)],
			werkzeuge: a ? (a.werkzeuge || []).slice() : ['dateien_lesen'],
			alle: !!(a && a.freigabe && a.freigabe.alle),
			gruppen: a && a.freigabe ? (a.freigabe.gruppen || []).slice() : [],
			motor: a ? a.motor || 'nextcloud' : 'nextcloud',
			ziel: a ? a.ziel || '' : ''
		};
		if (!a && o.verwaltung) { stand.alle = true; }
		behaelter.textContent = '';
		var form = el('form', 'hs-ag-form');
		form.noValidate = true;

		// Kopf: Vorschau und Name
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
		form.appendChild(kopf);
		function vorschauZeichnen() {
			vorschau.textContent = '';
			vorschau.appendChild(symbol({ symbol: stand.symbol, farbe: stand.farbe, name: name.value }, 'gross'));
			nameHilfe.textContent = name.value.trim() ? t('name_hilfe').replace('{n}', name.value.trim()) : '';
		}
		name.addEventListener('input', vorschauZeichnen);

		// Symbol und Farbe
		var aussehen = el('fieldset', 'hs-ag-block');
		aussehen.appendChild(el('legend', 'hs-ag-feldname', t('aussehen')));
		var symbole = el('div', 'hs-ag-symbole');
		symbole.setAttribute('role', 'radiogroup');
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
		form.appendChild(aussehen);
		function wahlZeichnen() {
			Array.prototype.forEach.call(symbole.children, function (b) { var an = b.dataset.wert === stand.symbol; b.classList.toggle('ist-gewaehlt', an); b.setAttribute('aria-checked', an ? 'true' : 'false'); });
			Array.prototype.forEach.call(farben.children, function (b) { var an = b.dataset.wert === stand.farbe; b.classList.toggle('ist-gewaehlt', an); b.setAttribute('aria-checked', an ? 'true' : 'false'); });
			vorschauZeichnen();
		}

		// Beschreibung und Anweisung
		var bFeld = el('label', 'hs-ag-feld');
		bFeld.appendChild(el('span', 'hs-ag-feldname', t('beschreibung')));
		var beschreibung = el('input');
		beschreibung.type = 'text';
		beschreibung.maxLength = 200;
		beschreibung.placeholder = t('beschreibung_ph');
		beschreibung.value = a ? a.beschreibung || '' : '';
		bFeld.appendChild(beschreibung);
		form.appendChild(bFeld);

		// Unterbau (nur Verwaltung, nur wenn das Gateway verbunden ist)
		var ocBereich = null, zielWahl = null;
		if (o.verwaltung && o.openclaw && o.openclaw.verbunden) {
			ocBereich = el('fieldset', 'hs-ag-block');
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
			form.appendChild(ocBereich);
		}

		var aFeld = el('label', 'hs-ag-feld hs-ag-nur-nc');
		aFeld.appendChild(el('span', 'hs-ag-feldname', t('anweisung')));
		var anweisung = el('textarea');
		anweisung.rows = 6;
		anweisung.maxLength = 8000;
		anweisung.placeholder = t('anweisung_ph');
		anweisung.value = a ? a.anweisung || '' : '';
		aFeld.appendChild(anweisung);
		form.appendChild(aFeld);

		// Werkzeuge
		var wBlock = el('fieldset', 'hs-ag-block hs-ag-nur-nc');
		wBlock.appendChild(el('legend', 'hs-ag-feldname', t('werkzeuge')));
		wBlock.appendChild(el('p', 'hs-ag-hinweis', t('werkzeuge_hinweis')));
		var erlaubt = {};
		(o.werkzeuge || []).forEach(function (w) { erlaubt[w.id] = w; });
		GRUPPEN_REIHE.forEach(function (g) {
			var w = erlaubt[g];
			if (!w && stand.werkzeuge.indexOf(g) < 0) { return; }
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
			wBlock.appendChild(z);
		});
		wBlock.appendChild(el('p', 'hs-ag-hinweis', t('keine_werkzeuge')));
		form.appendChild(wBlock);

		// Teilen
		var gruppen = o.gruppen || [];
		if (gruppen.length || o.verwaltung) {
			var tBlock = el('fieldset', 'hs-ag-block');
			tBlock.appendChild(el('legend', 'hs-ag-feldname', t('teilen')));
			var liste = el('div', 'hs-ag-gruppen');
			function haken(beschriftung, an, aendern, klasse) {
				var z = el('label', 'hs-ag-gruppe' + (klasse ? ' ' + klasse : ''));
				var box = el('input');
				box.type = 'checkbox';
				box.checked = an;
				box.addEventListener('change', function () { aendern(box.checked); });
				z.appendChild(box);
				z.appendChild(el('span', '', beschriftung));
				liste.appendChild(z);
				return box;
			}
			if (o.verwaltung) { haken(t('alle'), stand.alle, function (an) { stand.alle = an; }, 'hs-ag-gruppe-alle'); }
			gruppen.forEach(function (g) {
				haken(g.name, stand.gruppen.indexOf(g.id) >= 0, function (an) {
					stand.gruppen = stand.gruppen.filter(function (x) { return x !== g.id; });
					if (an) { stand.gruppen.push(g.id); }
				});
			});
			tBlock.appendChild(liste);
			tBlock.appendChild(el('p', 'hs-ag-hinweis', o.verwaltung ? t('teilen_hinweis_verwaltung') : t('teilen_hinweis')));
			form.appendChild(tBlock);
		}

		// Knöpfe
		var meldung = el('p', 'hs-ag-meldung');
		meldung.setAttribute('role', 'alert');
		form.appendChild(meldung);
		var knoepfe = el('div', 'hs-ag-knoepfe');
		var speichern = el('button', 'hs-ag-knopf hs-ag-primaer', t('speichern'));
		speichern.type = 'submit';
		var abbrechen = el('button', 'hs-ag-knopf', t('abbrechen'));
		abbrechen.type = 'button';
		abbrechen.addEventListener('click', function () { if (o.schliessen) { o.schliessen(); } });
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

		form.addEventListener('submit', function (e) {
			e.preventDefault();
			meldung.textContent = '';
			var daten = {
				name: name.value.trim(), symbol: stand.symbol, farbe: stand.farbe, beschreibung: beschreibung.value.trim(),
				anweisung: anweisung.value.trim(), werkzeuge: stand.werkzeuge.slice(),
				freigabe: { alle: stand.alle, gruppen: stand.gruppen.slice() },
				motor: stand.motor, ziel: zielWahl ? zielWahl.value : '', vorgefertigt: !!o.verwaltung
			};
			if (!daten.name) { meldung.textContent = t('f_name_fehlt'); name.focus(); return; }
			if (/[@<>]/.test(daten.name)) { meldung.textContent = t('f_name_zeichen'); name.focus(); return; }
			if (daten.motor === 'openclaw' && !daten.ziel) { meldung.textContent = t('f_ziel'); return; }
			speichern.disabled = true;
			o.speichern(daten).then(function () { speichern.disabled = false; }, function (code) {
				speichern.disabled = false;
				var text = t('f_' + (code || 'fehler'));
				meldung.textContent = text === 'f_' + code ? t('f_fehler') : text;
			});
		});

		wahlZeichnen();
		motorZeichnen();
		behaelter.appendChild(form);
		setTimeout(function () { if (!a) { name.focus({ preventScroll: true }); } }, 30);
		return { element: form };
	}

	window.HeimstartAgentEditor = { oeffnen: oeffnen, symbol: symbol, titel: function (neu) { return t(neu ? 'neu' : 'bearbeiten'); }, text: t };
})();
