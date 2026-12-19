/*
 * Chat-Leiste im Dashboard (in der Mitte, über den Apps aus apps.js): ein Fenster in das
 * Talk-Einzelgespräch des Nutzers mit dem Assistenten. Konto und Name des Assistenten stehen in
 * der App-Einstellung (assistent_konto, assistent_name; Vorgabe "assistent"/"Assistent"), die Texte folgen der
 * Sprache des Kontos (de, en, es, fr; siehe ladeAssistent und TEXTE unten).
 *
 * Die Leiste schickt die Nachricht über die Talk-API in dieses Gespräch; der Assistent antwortet
 * dort, zum Beispiel als Talk-Bot. Dieselbe Unterhaltung sieht man in Talk im Browser und in der
 * Talk-App auf dem Handy. Gibt es das Gespräch nicht, bleibt die Leiste weg.
 *
 * Seit 0.12.0 (19.12.2026, Matthias: „Es wird der KI Chat noch nicht auf heimstart in Claudias Profil angezeigt“): Hat ein Konto kein
 * Talk-Gespräch mit dem Assistenten, aber den KI-Chat der Kopfleiste (Agenten mit den Rechten der Person, chat.js), steht die Leiste
 * trotzdem da. Eine Frage öffnet dann das Fenster der Kopfleiste mit einem neuen Gespräch (window.hsKiChat.frage). Den Assistenten in
 * Talk bekommt so niemand, der ihn nicht hat: Er arbeitet mit seinem eigenen Konto und gehört in der Familien-Cloud Matthias.
 *
 * Neue Nachrichten holt sie per Long-Polling (Talk wartet bis zu 30 s auf etwas Neues),
 * solange die Leiste offen ist. So kommen auch Nachrichten an, die man auf dem Handy
 * geschrieben hat oder die der Assistent von sich aus schickt.
 */
(function () {
	'use strict';

	// Konto und Name des Assistenten (Initial State aus BeforeTemplateRenderedListener.php)
	function ladeAssistent() {
		try {
			if (window.OCP && OCP.InitialState) { return OCP.InitialState.loadState('heimstart', 'assistent'); }
		} catch (e) { /* weiter unten */ }
		try {
			var feld = document.getElementById('initial-state-heimstart-assistent');
			if (feld) { return JSON.parse(decodeURIComponent(escape(atob(feld.value)))); }
		} catch (e2) { /* Vorgabe */ }
		return {};
	}
	var ASSISTENT = ladeAssistent();
	var ASSISTENT_KONTO = ASSISTENT.konto || 'assistent';
	var NAME = ASSISTENT.name || 'Assistent';

	// Texte in der Sprache des Kontos (Nextcloud setzt <html lang>); {n} = Name des Assistenten
	var TEXTE = {
		de: { talk: 'In Talk öffnen', einklappen: 'Verlauf einklappen',
			schreib: 'Schreib {n} …', nachrichtAn: 'Nachricht an {n}', senden: 'Senden', denkt: '{n} denkt nach …',
			arbeitet: '{n} arbeitet daran … das kann eine Weile dauern',
			keineAntwort: '{n} hat nicht geantwortet. Bitte gleich noch einmal versuchen.',
			nichtRaus: 'Die Nachricht ging nicht raus. Bitte gleich noch einmal versuchen.' },
		en: { talk: 'Open in Talk', einklappen: 'Collapse history',
			schreib: 'Message {n} …', nachrichtAn: 'Message to {n}', senden: 'Send', denkt: '{n} is thinking …',
			arbeitet: '{n} is working on it … this may take a while',
			keineAntwort: '{n} did not reply. Please try again in a moment.',
			nichtRaus: 'The message could not be sent. Please try again in a moment.' },
		es: { talk: 'Abrir en Talk', einklappen: 'Contraer historial',
			schreib: 'Escribe a {n} …', nachrichtAn: 'Mensaje para {n}', senden: 'Enviar', denkt: '{n} está pensando …',
			arbeitet: '{n} está en ello … puede tardar un poco',
			keineAntwort: '{n} no ha respondido. Vuelve a intentarlo en un momento.',
			nichtRaus: 'El mensaje no se pudo enviar. Vuelve a intentarlo en un momento.' },
		fr: { talk: 'Ouvrir dans Talk', einklappen: "Replier l'historique",
			schreib: 'Écris à {n} …', nachrichtAn: 'Message à {n}', senden: 'Envoyer', denkt: '{n} réfléchit …',
			arbeitet: "{n} s'en occupe … cela peut prendre un moment",
			keineAntwort: "{n} n'a pas répondu. Réessaie dans un instant.",
			nichtRaus: "Le message n'a pas pu être envoyé. Réessaie dans un instant." }
	};
	// Ist der Name nur die Rolle (Vorgabe der Mandanten: Assistent, Assistant, Asistente), braucht der Satz
	// einen Artikel: „Schreib dem Assistenten …“ statt „Schreib Assistent …“ (Hinweis von
	// Matthias, 9.12.2026). Ein echter Name (z. B. „Max“) bleibt in den Sätzen oben.
	var TEXTE_ROLLE = {
		de: { schreib: 'Schreib dem Assistenten …',
			nachrichtAn: 'Nachricht an den Assistenten', denkt: 'Der Assistent denkt nach …',
			arbeitet: 'Der Assistent arbeitet daran … das kann eine Weile dauern',
			keineAntwort: 'Der Assistent hat nicht geantwortet. Bitte gleich noch einmal versuchen.' },
		en: { schreib: 'Message the assistant …',
			nachrichtAn: 'Message to the assistant', denkt: 'The assistant is thinking …',
			arbeitet: 'The assistant is working on it … this may take a while',
			keineAntwort: 'The assistant did not reply. Please try again in a moment.' },
		es: { schreib: 'Escribe al asistente …',
			nachrichtAn: 'Mensaje para el asistente', denkt: 'El asistente está pensando …',
			arbeitet: 'El asistente está en ello … puede tardar un poco',
			keineAntwort: 'El asistente no ha respondido. Vuelve a intentarlo en un momento.' },
		fr: { schreib: "Écris à l'assistant …",
			nachrichtAn: "Message à l'assistant", denkt: "L'assistant réfléchit …",
			arbeitet: "L'assistant s'en occupe … cela peut prendre un moment",
			keineAntwort: "L'assistant n'a pas répondu. Réessaie dans un instant." }
	};
	var ROLLE = /^(assistent|assistant|asistente)$/i.test(NAME);
	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	// Nur die Rolle: in der Sprache des Kontos zeigen (Titel und Beschriftung der Leiste)
	if (ROLLE) { NAME = { de: 'Assistent', en: 'Assistant', es: 'Asistente', fr: 'Assistant' }[SPRACHE] || NAME; }
	var NUR_FENSTER = false;        // 0.12.0: kein Talk-Gespräch, Fragen gehen an das Fenster der Kopfleiste (chat.js)
	function t(schluessel) {
		var rolle = ROLLE && (TEXTE_ROLLE[SPRACHE] || TEXTE_ROLLE.de)[schluessel];
		if (rolle) { return rolle; }
		var tabelle = TEXTE[SPRACHE] || TEXTE.de;
		return (tabelle[schluessel] || TEXTE.de[schluessel]).replace(/\{n\}/g, NAME);
	}
	var LAUSCH_S = 30;              // Long-Polling: so lange wartet Talk auf Neues
	var HINWEIS_MS = 15000;         // ab dann "arbeitet daran"
	var MAX_WARTEN_MS = 10 * 60 * 1000;

	var box = null, verlauf = null, eingabe = null, senden = null;
	var raum = null;                // Talk-Token des Gesprächs mit dem Assistenten
	var ich = null;                 // eigene Nutzer-ID
	var letzteId = 0;               // höchste angezeigte Nachrichten-ID
	var gezeigt = {};               // id -> true
	var geladen = null;             // Promise: alter Verlauf geholt
	var lauscht = false;            // läuft die Abfrage-Schleife?
	var wartetAufAssistent = null;        // Platzhalter "denkt nach", solange der Assistent antwortet
	var gesendetUm = 0;

	// ---------- Hilfen ----------
	function webroot() { return (window.OC && OC.webroot) || ''; }
	function token() {
		return (window.OC && OC.requestToken) || document.head.getAttribute('data-requesttoken') || '';
	}
	function nutzer() {
		return (window.OC && OC.getCurrentUser && OC.getCurrentUser().uid) || document.head.getAttribute('data-user') || '';
	}

	function api(methode, pfad, daten) {
		var url = webroot() + '/ocs/v2.php' + pfad;
		var opt = {
			method: methode,
			credentials: 'same-origin',
			headers: { 'OCS-APIRequest': 'true', 'requesttoken': token(), 'Accept': 'application/json' }
		};
		if (daten && methode === 'GET') {
			url += '?' + Object.keys(daten).map(function (k) {
				return encodeURIComponent(k) + '=' + encodeURIComponent(daten[k]);
			}).join('&');
		} else if (daten) {
			opt.headers['Content-Type'] = 'application/json';
			opt.body = JSON.stringify(daten);
		}
		return fetch(url, opt).then(function (r) {
			if (r.status === 304) { return { status: 304, daten: null }; }
			return r.text().then(function (t) {
				var j = null;
				try { j = JSON.parse(t); } catch (e) { /* kein JSON */ }
				if (j && j.ocs && j.ocs.data !== undefined) { j = j.ocs.data; }
				return { status: r.status, daten: j };
			});
		});
	}

	function warte(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	// ---------- Kleines, sicheres Markdown (erst alles maskieren, dann wenige Regeln) ----------
	function esc(s) {
		return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}
	function inline(s) {
		s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
		s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
		s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
		s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
		return s;
	}
	function markdown(text) {
		var teile = String(text || '').split(/```/);
		var html = '';
		teile.forEach(function (teil, i) {
			if (i % 2 === 1) {
				html += '<pre><code>' + esc(teil.replace(/^[^\n]*\n/, '')) + '</code></pre>';
				return;
			}
			var zeilen = esc(teil).split('\n');
			var liste = null, absatz = [];
			function absatzZu() { if (absatz.length) { html += '<p>' + inline(absatz.join('<br>')) + '</p>'; absatz = []; } }
			function listeZu() { if (liste) { html += '</' + liste + '>'; liste = null; } }
			zeilen.forEach(function (z) {
				var m;
				if ((m = /^\s*[-*•]\s+(.*)$/.exec(z))) {
					absatzZu(); if (liste !== 'ul') { listeZu(); html += '<ul>'; liste = 'ul'; }
					html += '<li>' + inline(m[1]) + '</li>';
				} else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(z))) {
					absatzZu(); if (liste !== 'ol') { listeZu(); html += '<ol>'; liste = 'ol'; }
					html += '<li>' + inline(m[1]) + '</li>';
				} else if ((m = /^\s*#{1,6}\s+(.*)$/.exec(z))) {
					absatzZu(); listeZu(); html += '<p class="ki-titel">' + inline(m[1]) + '</p>';
				} else if (/^\s*$/.test(z)) {
					absatzZu(); listeZu();
				} else {
					listeZu(); absatz.push(z);
				}
			});
			absatzZu(); listeZu();
		});
		return html;
	}

	// Talk ersetzt Erwähnungen, Dateien usw. durch {platzhalter}; Namen wieder einsetzen
	function klartext(m) {
		var p = m.messageParameters || {};
		return String(m.message || '').replace(/\{([a-z0-9_-]+)\}/gi, function (ganz, k) {
			return p[k] && p[k].name ? p[k].name : ganz;
		});
	}

	// ---------- Anzeige ----------
	function aufklappen(an) {
		box.classList.toggle('ist-offen', an);
		if (an) { alterVerlauf().then(lausche); }
	}

	function nachricht(rolle, text) {
		var zeile = el('div', 'ki-zeile ki-' + rolle);
		var blase = el('div', 'ki-blase');
		if (rolle === 'ki') { blase.innerHTML = markdown(text); } else { blase.textContent = text; }
		zeile.appendChild(blase);
		// Neue Zeilen immer vor dem "denkt nach"-Platzhalter, damit er unten bleibt
		if (wartetAufAssistent && wartetAufAssistent.isConnected && rolle === 'ich') {
			verlauf.insertBefore(zeile, wartetAufAssistent);
		} else {
			verlauf.appendChild(zeile);
		}
		verlauf.scrollTop = verlauf.scrollHeight;
		return zeile;
	}

	function denkt() {
		var zeile = el('div', 'ki-zeile ki-ki ki-denkt');
		var blase = el('div', 'ki-blase');
		blase.innerHTML = '<span class="ki-punkte"><i></i><i></i><i></i></span><span class="ki-schimmer">' + esc(t('denkt')) + '</span>';
		zeile.appendChild(blase);
		verlauf.appendChild(zeile);
		verlauf.scrollTop = verlauf.scrollHeight;
		setTimeout(function () {
			var s = zeile.querySelector('.ki-schimmer');
			if (s && zeile.isConnected) { s.textContent = t('arbeitet'); }
		}, HINWEIS_MS);
		return zeile;
	}

	function fertigGewartet() {
		if (wartetAufAssistent) { wartetAufAssistent.remove(); wartetAufAssistent = null; }
		setzeBeschaeftigt(false);
	}

	function fehler(text) {
		var z = nachricht('ki', text);
		z.classList.add('ki-fehler');
	}

	function setzeBeschaeftigt(an) {
		box.classList.toggle('ist-am-denken', an);
		senden.disabled = an;
	}

	// Eine Talk-Nachricht anzeigen (doppelte und Systemnachrichten auslassen)
	function zeige(m) {
		if (!m || gezeigt[m.id]) { return false; }
		gezeigt[m.id] = true;
		if (m.id > letzteId) { letzteId = m.id; }
		if (m.systemMessage || m.messageType === 'system' || m.messageType === 'command') { return false; }
		var text = klartext(m);
		if (!text.trim()) { return false; }
		var vonAssistent = m.actorType === 'bots' || (m.actorType === 'users' && m.actorId === ASSISTENT_KONTO);
		var vonMir = m.actorType === 'users' && m.actorId === ich;
		if (!vonAssistent && !vonMir) { return false; }
		if (vonAssistent && wartetAufAssistent) { wartetAufAssistent.remove(); wartetAufAssistent = null; }
		nachricht(vonAssistent ? 'ki' : 'ich', text);
		if (vonAssistent) { setzeBeschaeftigt(false); }
		return vonAssistent;
	}

	// ---------- Talk ----------
	function findeRaum() {
		return api('GET', '/apps/spreed/api/v4/room', { noStatusUpdate: 1 }).then(function (r) {
			if (r.status !== 200 || !Array.isArray(r.daten)) { return null; }
			var treffer = r.daten.filter(function (x) { return x.type === 1 && x.name === ASSISTENT_KONTO; })[0];
			return treffer ? treffer.token : null;
		});
	}

	function alterVerlauf() {
		if (geladen) { return geladen; }
		geladen = api('GET', '/apps/spreed/api/v1/chat/' + raum, { lookIntoFuture: 0, limit: 30, setReadMarker: 0 })
			.then(function (r) {
				if (r.status !== 200 || !Array.isArray(r.daten)) { return; }
				r.daten.slice().reverse().forEach(zeige);
			})
			.catch(function () { /* dann eben ohne alten Verlauf */ });
		return geladen;
	}

	// Long-Polling, solange die Leiste offen ist (oder noch auf den Assistenten gewartet wird)
	function lausche() {
		if (lauscht || !raum) { return; }
		lauscht = true;
		(function runde() {
			var offen = box.classList.contains('ist-offen');
			if (!offen && !wartetAufAssistent) { lauscht = false; return; }
			if (wartetAufAssistent && Date.now() - gesendetUm > MAX_WARTEN_MS) {
				fertigGewartet();
				fehler(t('keineAntwort'));
			}
			api('GET', '/apps/spreed/api/v1/chat/' + raum, {
				lookIntoFuture: 1, timeout: LAUSCH_S, limit: 50,
				lastKnownMessageId: letzteId, includeLastKnown: 0, setReadMarker: offen ? 1 : 0
			}).then(function (r) {
				if (r.status === 200 && Array.isArray(r.daten)) { r.daten.forEach(zeige); }
				return r.status === 200 || r.status === 304 ? null : warte(5000);
			}).catch(function () { return warte(5000); }).then(runde);
		})();
	}

	function abschicken() {
		var text = eingabe.value.trim();
		if (!text || senden.disabled) { return; }
		eingabe.value = '';
		passeHoeheAn();
		if (NUR_FENSTER) {
			eingabe.blur();
			window.hsKiChat.frage(text);
			return;
		}
		aufklappen(true);
		setzeBeschaeftigt(true);
		alterVerlauf().then(function () {
			var eigene = nachricht('ich', text);
			return api('POST', '/apps/spreed/api/v1/chat/' + raum, { message: text }).then(function (r) {
				if (r.status !== 201 || !r.daten) { throw new Error('Senden'); }
				// Die eigene Nachricht steht schon da; nicht noch einmal aus der Abfrage zeigen
				if (gezeigt[r.daten.id]) { eigene.remove(); } else { gezeigt[r.daten.id] = true; }
				if (r.daten.id > letzteId) { letzteId = r.daten.id; }
				gesendetUm = Date.now();
				wartetAufAssistent = denkt();
				alterVerlauf().then(lausche);
			});
		}).catch(function () {
			fertigGewartet();
			fehler(t('nichtRaus'));
		}).then(function () { eingabe.focus(); });
	}

	function passeHoeheAn() {
		eingabe.style.height = 'auto';
		eingabe.style.height = Math.min(eingabe.scrollHeight, 160) + 'px';
	}

	var PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

	function baue() {
		// Die zweite Zeile „Was kann der Assistent für dich tun?“ ist seit 10.12.2026 weg (Wunsch von Matthias)
		box = el('section', 'ki-box');
		box.id = 'ki-leiste';
		box.setAttribute('aria-label', NAME);

		var karte = el('div', 'ki-karte');
		var glut = el('div', 'ki-glut');
		glut.setAttribute('aria-hidden', 'true');

		var kopf = el('div', 'ki-kopf');
		kopf.appendChild(el('span', 'ki-kopf-titel', NAME));
		var zu = el('button', 'ki-knopf ki-zu', '×');
		zu.type = 'button';
		zu.setAttribute('aria-label', t('einklappen'));
		zu.addEventListener('click', function () { aufklappen(false); });
		if (!NUR_FENSTER) {
			var talk = el('a', 'ki-knopf', t('talk'));
			talk.href = webroot() + '/index.php/call/' + raum;
			kopf.appendChild(talk);
		}
		kopf.appendChild(zu);

		var huelle = el('div', 'ki-huelle');
		verlauf = el('div', 'ki-verlauf');
		verlauf.setAttribute('aria-live', 'polite');
		huelle.appendChild(kopf);
		huelle.appendChild(verlauf);

		var form = el('form', 'ki-leiste');
		var funke = el('span', 'ki-funke');
		funke.setAttribute('aria-hidden', 'true');
		eingabe = el('textarea', 'ki-eingabe');
		eingabe.rows = 1;
		eingabe.placeholder = t('schreib');
		eingabe.setAttribute('aria-label', t('nachrichtAn'));

		senden = el('button', 'ki-senden');
		senden.type = 'submit';
		senden.setAttribute('aria-label', t('senden'));
		senden.innerHTML = PFEIL;

		form.appendChild(funke);
		form.appendChild(eingabe);
		form.appendChild(senden);

		karte.appendChild(huelle);
		karte.appendChild(form);
		box.appendChild(glut);
		box.appendChild(karte);

		form.addEventListener('submit', function (e) { e.preventDefault(); abschicken(); });
		eingabe.addEventListener('input', passeHoeheAn);
		eingabe.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); abschicken(); }
			if (e.key === 'Escape') { aufklappen(false); eingabe.blur(); }
		});
		eingabe.addEventListener('focus', function () {
			if (NUR_FENSTER) { return; }
			alterVerlauf().then(function () { if (verlauf.children.length) { aufklappen(true); } });
		});
		document.addEventListener('keydown', function (e) {
			if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K') && document.body.contains(box)) {
				e.preventDefault();
				eingabe.focus();
			}
		});
	}

	// In den Platz der Startseite (apps.js) setzen, sonst direkt unter die Begrüßung
	function einhaengen() {
		var host = document.querySelector('#app-dashboard');
		if (!host || !box) { return; }
		var platz = host.querySelector('.hs-ki-platz');
		if (platz) {
			if (box.parentNode !== platz) { platz.appendChild(box); }
			return;
		}
		if (box.isConnected) { return; }
		var gruss = host.querySelector(':scope > h2');
		host.insertBefore(box, gruss ? gruss.nextSibling : host.firstChild);
	}

	// Für die Ladeanimation (apps.js): die Leiste steht, oder es gibt keine
	function gemeldet() {
		window.hsKiBereit = true;
		document.dispatchEvent(new Event('hs-ki-bereit'));
	}

	function start() {
		ich = nutzer();
		if (!ich || ich === ASSISTENT_KONTO) { gemeldet(); return; }
		// Nur zeigen, wenn es das Gespräch mit dem Assistenten gibt (sonst ist er für dieses Konto nicht eingerichtet)
		findeRaum().catch(function () { return null; }).then(function (t) {
			if (!t) {
				// Kein Talk-Gespräch: dann der KI-Chat der Kopfleiste, wenn es ihn gibt (sonst bleibt die Leiste weg)
				if (!window.hsKiChat) { return; }
				NUR_FENSTER = true;
			}
			raum = t;
			baue();
			einhaengen();
			var wurzel = document.getElementById('content') || document.body;
			new MutationObserver(einhaengen).observe(wurzel, { childList: true, subtree: true });
		}).catch(function () { /* ohne Talk keine Leiste */ }).then(gemeldet);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', start);
	} else {
		start();
	}
})();
