/*
 * KI-Chat in der Kopfleiste (17.12.2026, Wunsch von Matthias): Ein Symbol ersetzt die Glocke der Benachrichtigungen und öffnet ein
 * Fenster am rechten Rand, ohne die Seite zu verlassen. Ist gerade eine Datei offen (Excel, Word, Text im Editor oder in der
 * Dateien-App), steht sie als „Kontext“ im Fenster: Der Assistent bekommt ihren Inhalt, gelesen mit den Rechten des Kontos
 * (ChatController.php). Gespräche lassen sich neu beginnen, archivieren und löschen; ältere löscht der Server selbst
 * (BackgroundJob/Aufraeumen.php).
 *
 * Es ist derselbe Assistent wie in Talk, nur ein anderer Zugang: jedes Gespräch hat beim Assistenten seine eigene Sitzung.
 * Die Seite lädt dieses Skript nur, wenn der Administrator den Assistenten eingetragen hat (Listener); sonst bleibt die Glocke.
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
	// Heißt der Assistent nur so (Vorgabe der Mandanten), braucht der Satz einen Artikel („Schreib dem Assistenten …“); ein Name bleibt
	var TEXTE_ROLLE = {
		de: { schreib: 'Schreib dem Assistenten …', denkt: 'Der Assistent denkt nach …', arbeitet: 'Der Assistent arbeitet daran … das kann eine Weile dauern' },
		en: { schreib: 'Message the assistant …', denkt: 'The assistant is thinking …', arbeitet: 'The assistant is working on it … this may take a while' },
		es: { schreib: 'Escribe al asistente …', denkt: 'El asistente está pensando …', arbeitet: 'El asistente está en ello … puede tardar un poco' },
		fr: { schreib: "Écris à l'assistant …", denkt: "L'assistant réfléchit …", arbeitet: "L'assistant s'en occupe … cela peut prendre un moment" }
	};
	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	var ROLLE = /^(assistent|assistant|asistente)$/i.test(NAME);
	function t(k) {
		var rolle = ROLLE && (TEXTE_ROLLE[SPRACHE] || TEXTE_ROLLE.de)[k];
		if (rolle) { return rolle; }
		var tab = TEXTE[SPRACHE] || TEXTE.de;
		return String(tab[k] !== undefined ? tab[k] : TEXTE.de[k]).replace(/\{n\}/g, NAME);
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
		kopieren: 'M9 3h10a2 2 0 0 1 2 2v12h-2V5H9V3zM5 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z'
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
			zeilen.forEach(function (z) {
				var m;
				if ((m = /^\s*[-*•]\s+(.*)$/.exec(z))) { absatzZu(); if (liste !== 'ul') { listeZu(); html += '<ul>'; liste = 'ul'; } html += '<li>' + inline(m[1]) + '</li>'; }
				else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(z))) { absatzZu(); if (liste !== 'ol') { listeZu(); html += '<ol>'; liste = 'ol'; } html += '<li>' + inline(m[1]) + '</li>'; }
				else if ((m = /^\s*#{1,6}\s+(.*)$/.exec(z))) { absatzZu(); listeZu(); html += '<p class="hs-chat-ueberschrift">' + inline(m[1]) + '</p>'; }
				else if (/^\s*$/.test(z)) { absatzZu(); listeZu(); }
				else { listeZu(); absatz.push(z); }
			});
			absatzZu(); listeZu();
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
	var offen = false, ansicht = 'chat';
	var aktuell = { id: null, titel: '', nachrichten: [] };   // das gezeigte Gespräch (id null: neu, noch nicht angelegt)
	var alleChats = [];
	var wartet = false;                                       // eine Antwort ist unterwegs
	var abfrage = null;                                       // Zeitgeber der Abfrage, solange eine Antwort aussteht
	var datei = null;                                         // die offene Datei { id, name, pfad } oder null
	var dateiId = 0, kontextAus = false;                      // gemeldete Datei-ID aus der Adresse; Kontext vom Nutzer abgeschaltet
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
		knopf.addEventListener('click', function () { umschalten(); });
		box.appendChild(knopf);
		var glocke = ende.querySelector('#notifications');
		ende.insertBefore(box, glocke || ende.firstChild);
		document.body.classList.add('hs-chat-ersetzt');   // blendet die Glocke aus (chat.css)
		return true;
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
		zurueckKnopf = ikon('zurueck', t('zurueck'), function () { ansichtWechseln('chat'); });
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

		kontextBox = el('div', 'hs-chat-kontext');
		kontextBox.hidden = true;
		wurzel.appendChild(kontextBox);

		verlaufBox = el('div', 'hs-chat-verlauf');
		verlaufBox.setAttribute('role', 'log');
		verlaufBox.setAttribute('aria-live', 'polite');
		wurzel.appendChild(verlaufBox);

		listeBox = el('div', 'hs-chat-liste');
		listeBox.hidden = true;
		wurzel.appendChild(listeBox);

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
		formular.appendChild(eingabe);
		formular.appendChild(sendeKnopf);
		wurzel.appendChild(formular);

		eingabe.addEventListener('input', function () { wachsen(); sendeKnopf.disabled = wartet || !eingabe.value.trim(); });
		eingabe.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); formular.requestSubmit(); }
		});
		formular.addEventListener('submit', function (e) {
			e.preventDefault();
			var text = eingabe.value.trim();
			if (text && !wartet) { eingabe.value = ''; wachsen(); sendeKnopf.disabled = true; senden(text); }
		});
		wurzel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); oeffnen(false); } });
		document.body.appendChild(wurzel);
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
		if (daten.chat) { aktuell = { id: daten.chat.id, titel: daten.chat.titel || '', nachrichten: daten.nachrichten || [], archiviert: !!daten.chat.archiviert }; spei('hsChatId', String(daten.chat.id)); }
		wartet = aktuell.nachrichten.some(function (n) { return n.status === 'laeuft'; });
		zeichneAlles();
		abfrageUhr();
	}

	// ---------- Anzeige ----------
	function zeichneAlles() {
		if (!wurzel) { return; }
		kopfTitel.textContent = ansicht === 'liste' ? t('verlauf') : (aktuell.titel || t('neu_titel'));
		archivKnopf.hidden = ansicht === 'liste' || !aktuell.id || !aktuell.nachrichten.length;
		archivKnopf.setAttribute('title', aktuell.archiviert ? t('herausholen') : t('archivieren'));
		sendeKnopf.disabled = wartet || !eingabe.value.trim();
		wurzel.classList.toggle('hs-chat-wartet', wartet);
		zeichneKontext();
		zeichneVerlauf();
		if (ansicht === 'liste') { zeichneListe(); }
	}

	function nachrichtKnoten(n) {
		var k = el('div', 'hs-chat-nachricht ' + (n.rolle === 'user' ? 'hs-chat-user' : 'hs-chat-assistent'));
		if (n.rolle === 'user') {
			var blase = el('div', 'hs-chat-blase');
			blase.textContent = n.text;
			k.appendChild(blase);
			if (n.kontext && n.kontext.name) {
				var tag = el('div', 'hs-chat-tag');
				tag.appendChild(svg(PFADE.datei));
				tag.appendChild(document.createTextNode(n.kontext.name));
				k.appendChild(tag);
			}
			return k;
		}
		if (n.status === 'laeuft') {
			k.classList.add('hs-chat-denkt');
			var punkte = el('div', 'hs-chat-punkte');
			punkte.appendChild(el('span')); punkte.appendChild(el('span')); punkte.appendChild(el('span'));
			k.appendChild(punkte);
			var wie = el('div', 'hs-chat-denkt-text', (Date.now() / 1000 - (n.zeit || 0)) > 15 && n.zeit ? t('arbeitet') : t('denkt'));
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
		verlaufBox.hidden = ansicht === 'liste';
		verlaufBox.textContent = '';
		if (!aktuell.nachrichten.length) {
			var leer = el('div', 'hs-chat-leer');
			leer.appendChild(el('div', 'hs-chat-gruss', t('gruss')));
			if (datei && !kontextAus) { leer.appendChild(el('div', 'hs-chat-sicht', t('sicht').replace('{d}', datei.name))); }
			var vorschlaege = el('div', 'hs-chat-vorschlaege');
			(datei && !kontextAus ? ['vorschlag_datei_1', 'vorschlag_datei_2'] : ['vorschlag_1', 'vorschlag_2']).forEach(function (k) {
				var b = el('button', 'hs-chat-vorschlag', t(k));
				b.type = 'button';
				b.addEventListener('click', function () { if (!wartet) { senden(t(k)); } });
				vorschlaege.appendChild(b);
			});
			leer.appendChild(vorschlaege);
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
		kontextAus = false;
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
		kontextBox.hidden = !datei || ansicht === 'liste';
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
		var vorbereitung = aktuell.id ? Promise.resolve(aktuell.id) : api('POST', '/chat').then(function (r) {
			if (r.status !== 200 || !r.daten || !r.daten.chat) { throw new Error('anlegen'); }
			aktuell = { id: r.daten.chat.id, titel: '', nachrichten: [] };
			spei('hsChatId', String(aktuell.id));
			return aktuell.id;
		});
		var jetzt = Math.floor(Date.now() / 1000);
		vorbereitung.then(function (id) {
			aktuell.nachrichten.push({ id: -1, rolle: 'user', text: text, status: 'fertig', kontext: kontext ? { datei: datei.id, name: datei.name } : null, zeit: jetzt });
			aktuell.nachrichten.push({ id: -2, rolle: 'assistant', text: '', status: 'laeuft', kontext: null, zeit: jetzt });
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
		var m = aktuell.nachrichten[aktuell.nachrichten.length - 1];
		if (m && m.id < 0 && m.rolle === 'assistant') { m.status = 'fehler'; m.text = text; }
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
		aktuell = { id: null, titel: '', nachrichten: [] };
		wartet = false;
		spei('hsChatId', null);
		ansichtWechseln('chat');
		eingabe.focus({ preventScroll: true });
	}
	function ansichtWechseln(wohin) {
		ansicht = wohin;
		listeBox.hidden = wohin !== 'liste';
		formular.hidden = wohin === 'liste';
		zurueckKnopf.hidden = wohin !== 'liste';
		verlaufKnopfEl.hidden = wohin === 'liste';
		wurzel.classList.toggle('hs-chat-listenansicht', wohin === 'liste');
		zeichneAlles();
	}
	function listeOeffnen() {
		ansichtWechseln('liste');
		api('GET', '/chat').then(function (r) {
			alleChats = r.status === 200 && r.daten && r.daten.chats ? r.daten.chats : [];
			zeichneListe();
		}).catch(function () { alleChats = []; zeichneListe(); });
	}
	function zeichneListe() {
		listeBox.textContent = '';
		function abschnitt(titel, chats, archiviert) {
			if (!chats.length) { return; }
			listeBox.appendChild(el('div', 'hs-chat-abschnitt', titel));
			chats.forEach(function (c) {
				var zeile = el('div', 'hs-chat-zeile' + (aktuell.id === c.id ? ' ist-aktuell' : ''));
				var haupt = el('button', 'hs-chat-zeile-haupt');
				haupt.type = 'button';
				haupt.appendChild(el('span', 'hs-chat-zeile-titel', c.titel || t('neu_titel')));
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
						if (aktuell.id === c.id) { aktuell = { id: null, titel: '', nachrichten: [] }; spei('hsChatId', null); }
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
		// Nach einem Seitenwechsel offen bleiben (das Fenster zeigt dasselbe Gespräch weiter)
		if (lies('hsChatOffen') === '1') { oeffnen(true, true); }
	}
	// Strg/Cmd + Umschalt + Leertaste öffnet und schließt den Chat von überall
	document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'Space') { e.preventDefault(); umschalten(); } });

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
