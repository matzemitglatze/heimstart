/*
 * ?-Knopf mit Erklär-Fenster (heimstart 0.10.0, 18.12.2026, Wunsch von Matthias): Neben jedem Recht eines Agenten („Was darf der Agent?“)
 * sitzt ein „?“. Es öffnet ein kleines Fenster mit einer festen Erklärung (sofort, ohne Wartezeit) und einem kleinen Chat: Fragen dazu
 * beantwortet das Sprachmodell, aber nur aus den festen Texten (AgentenController::erklaeren, daten/erklaerungen.json). So erfindet es
 * nichts über Rechte. Nichts wird gespeichert. Texte de, en, es, fr nach der Sprache der Seite.
 *
 * Benutzt von agenteditor.js (Formular), chat.js (Karten „Recht anfragen“, Details eines Agenten) und verwaltung.js.
 */
(function () {
	'use strict';

	var TEXTE = {
		de: { hilfe: 'Was bedeutet das?', frag: 'Frag nach …', fragen: 'Fragen', zu: 'Schließen', denkt: 'Denkt nach …', laden: 'Lädt …',
			fehler: 'Keine Antwort bekommen. Bitte gleich noch einmal versuchen.', nicht_eingerichtet: 'Fragen gehen hier nicht, weil kein Sprachmodell eingerichtet ist.',
			hinweis: 'Antworten stützen sich nur auf diese Erklärungen.', genug: 'Für weitere Fragen das Fenster bitte neu öffnen.', ladefehler: 'Die Erklärung ließ sich nicht laden.', du: 'Du', hilfe_name: 'Hilfe' },
		en: { hilfe: 'What does this mean?', frag: 'Ask about it …', fragen: 'Ask', zu: 'Close', denkt: 'Thinking …', laden: 'Loading …',
			fehler: 'No answer received. Please try again in a moment.', nicht_eingerichtet: 'Questions do not work here because no language model is set up.',
			hinweis: 'Answers are based only on these explanations.', genug: 'For more questions, please open the window again.', ladefehler: 'The explanation could not be loaded.', du: 'You', hilfe_name: 'Help' },
		es: { hilfe: '¿Qué significa esto?', frag: 'Pregunta …', fragen: 'Preguntar', zu: 'Cerrar', denkt: 'Pensando …', laden: 'Cargando …',
			fehler: 'No hubo respuesta. Vuelve a intentarlo en un momento.', nicht_eingerichtet: 'Aquí no se pueden hacer preguntas porque no hay ningún modelo de lenguaje configurado.',
			hinweis: 'Las respuestas se basan solo en estas explicaciones.', genug: 'Para más preguntas, vuelve a abrir la ventana.', ladefehler: 'No se pudo cargar la explicación.', du: 'Tú', hilfe_name: 'Ayuda' },
		fr: { hilfe: 'Qu’est-ce que cela veut dire ?', frag: 'Pose une question …', fragen: 'Demander', zu: 'Fermer', denkt: 'Réfléchit …', laden: 'Chargement …',
			fehler: 'Pas de réponse. Réessaie dans un instant.', nicht_eingerichtet: "Les questions ne fonctionnent pas ici, car aucun modèle de langage n'est configuré.",
			hinweis: 'Les réponses se basent uniquement sur ces explications.', genug: 'Pour d’autres questions, rouvre la fenêtre.', ladefehler: "L'explication n'a pas pu être chargée.", du: 'Toi', hilfe_name: 'Aide' }
	};
	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	if (!TEXTE[SPRACHE]) { SPRACHE = 'en'; }
	function t(k) { return (TEXTE[SPRACHE] || TEXTE.de)[k] || TEXTE.de[k]; }
	var MAX_FRAGEN = 6;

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
		if (daten !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(daten); }
		return fetch(webroot() + '/apps/heimstart' + pfad, opt).then(function (r) {
			return r.json().then(function (j) { return { status: r.status, daten: j }; }, function () { return { status: r.status, daten: null }; });
		});
	}

	var themen = null;   // Promise: { themen: {id: {titel, text, fragen}}, chat: bool }
	function laden() {
		if (!themen) {
			themen = api('GET', '/agenten/erklaerungen?sprache=' + encodeURIComponent(SPRACHE)).then(function (r) {
				if (r.status !== 200 || !r.daten || !r.daten.themen) { themen = null; throw new Error('laden'); }
				return r.daten;
			});
		}
		return themen;
	}

	var offen = null;   // { fenster, anker, zu }

	function schliessen(fokusZurueck) {
		if (!offen) { return; }
		var o = offen;
		offen = null;
		document.removeEventListener('mousedown', o.aussen, true);
		window.removeEventListener('resize', o.lage);
		window.removeEventListener('scroll', o.lage, true);
		o.fenster.remove();
		if (o.anker) { o.anker.setAttribute('aria-expanded', 'false'); }
		if (fokusZurueck && o.anker && document.body.contains(o.anker)) { o.anker.focus({ preventScroll: true }); }
	}

	function lageSetzen(fenster, anker) {
		var r = anker.getBoundingClientRect();
		var vw = document.documentElement.clientWidth, vh = window.innerHeight;
		var breite = Math.min(360, vw - 16);
		fenster.style.width = breite + 'px';
		var links = Math.max(8, Math.min(r.right - breite + 14, vw - breite - 8));
		fenster.style.left = links + 'px';
		var untenPlatz = vh - r.bottom - 12, obenPlatz = r.top - 12;
		var unten = untenPlatz >= 320 || untenPlatz >= obenPlatz;
		var hoehe = Math.max(200, Math.min(460, unten ? untenPlatz : obenPlatz));
		fenster.style.maxHeight = hoehe + 'px';
		if (unten) { fenster.style.top = (r.bottom + 6) + 'px'; fenster.style.bottom = ''; }
		else { fenster.style.bottom = (vh - r.top + 6) + 'px'; fenster.style.top = ''; }
		fenster.classList.toggle('ist-oben', !unten);
	}

	/** Das Fenster zu einem Thema neben dem Knopf öffnen (ein zweiter Klick auf denselben Knopf schließt es) */
	function oeffnen(anker, thema) {
		if (offen && offen.anker === anker) { schliessen(true); return; }
		schliessen(false);
		var fenster = el('div', 'hs-erk');
		fenster.setAttribute('role', 'dialog');
		var titelId = 'hs-erk-titel-' + Math.random().toString(36).slice(2, 8);
		fenster.setAttribute('aria-labelledby', titelId);
		var kopf = el('div', 'hs-erk-kopf');
		var titel = el('div', 'hs-erk-titel', t('laden'));
		titel.id = titelId;
		kopf.appendChild(titel);
		var zu = el('button', 'hs-erk-zu');
		zu.type = 'button';
		zu.setAttribute('aria-label', t('zu'));
		zu.setAttribute('title', t('zu'));
		zu.textContent = '×';
		zu.addEventListener('click', function () { schliessen(true); });
		kopf.appendChild(zu);
		fenster.appendChild(kopf);
		var inhalt = el('div', 'hs-erk-inhalt');
		fenster.appendChild(inhalt);
		var verlaufBox = el('div', 'hs-erk-verlauf');
		verlaufBox.setAttribute('aria-live', 'polite');
		var vorschlaege = el('div', 'hs-erk-vorschlaege');
		var form = el('form', 'hs-erk-form');
		var feld = el('input', 'hs-erk-feld');
		feld.type = 'text';
		feld.maxLength = 500;
		feld.placeholder = t('frag');
		feld.setAttribute('aria-label', t('frag'));
		var senden = el('button', 'hs-erk-senden', t('fragen'));
		senden.type = 'submit';
		form.appendChild(feld);
		form.appendChild(senden);
		document.body.appendChild(fenster);

		var o = { fenster: fenster, anker: anker };
		o.aussen = function (e) { if (!fenster.contains(e.target) && !anker.contains(e.target)) { schliessen(false); } };
		o.lage = function () { if (document.body.contains(anker)) { lageSetzen(fenster, anker); } else { schliessen(false); } };
		offen = o;
		anker.setAttribute('aria-expanded', 'true');
		document.addEventListener('mousedown', o.aussen, true);
		window.addEventListener('resize', o.lage);
		window.addEventListener('scroll', o.lage, true);
		fenster.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); schliessen(true); }
		});
		lageSetzen(fenster, anker);

		var verlauf = [], wartet = false, chatGeht = true;
		function zeile(rolle, text, klasse) {
			var z = el('div', 'hs-erk-nachricht hs-erk-' + rolle + (klasse ? ' ' + klasse : ''));
			z.appendChild(el('span', 'hs-erk-wer', rolle === 'user' ? t('du') : t('hilfe_name')));
			z.appendChild(el('span', 'hs-erk-text', text));
			verlaufBox.appendChild(z);
			inhalt.scrollTop = inhalt.scrollHeight;
			return z;
		}
		function fragen(text) {
			text = String(text || '').trim();
			if (!text || wartet || !chatGeht) { return; }
			if (verlauf.filter(function (v) { return v.rolle === 'user'; }).length >= MAX_FRAGEN) { zeile('hilfe', t('genug'), 'ist-hinweis'); return; }
			wartet = true;
			senden.disabled = true;
			feld.value = '';
			vorschlaege.hidden = true;
			zeile('user', text);
			var denkt = zeile('hilfe', t('denkt'), 'ist-denkt');
			api('POST', '/agenten/erklaeren', { thema: thema, frage: text, verlauf: verlauf, sprache: SPRACHE }).then(function (r) {
				denkt.remove();
				if (r.status === 200 && r.daten && r.daten.antwort) {
					verlauf.push({ rolle: 'user', text: text });
					verlauf.push({ rolle: 'hilfe', text: r.daten.antwort });
					zeile('hilfe', r.daten.antwort);
				} else if (r.status === 503) {
					chatGeht = false;
					zeile('hilfe', t('nicht_eingerichtet'), 'ist-hinweis');
					form.hidden = true;
				} else {
					zeile('hilfe', t('fehler'), 'ist-fehler');
				}
			}, function () { denkt.remove(); zeile('hilfe', t('fehler'), 'ist-fehler'); }).then(function () {
				wartet = false;
				senden.disabled = false;
				if (offen === o) { feld.focus({ preventScroll: true }); }
			});
		}
		form.addEventListener('submit', function (e) { e.preventDefault(); fragen(feld.value); });

		laden().then(function (d) {
			if (offen !== o) { return; }
			var th = d.themen[thema] || d.themen.grundsatz;
			titel.textContent = th.titel;
			inhalt.appendChild(el('p', 'hs-erk-erklaerung', th.text));
			inhalt.appendChild(verlaufBox);
			if (d.chat) {
				(th.fragen || []).forEach(function (f) {
					var b = el('button', 'hs-erk-vorschlag', f);
					b.type = 'button';
					b.addEventListener('click', function () { fragen(f); });
					vorschlaege.appendChild(b);
				});
				inhalt.appendChild(vorschlaege);
				fenster.appendChild(form);
				fenster.appendChild(el('div', 'hs-erk-hinweis', t('hinweis')));
			}
			lageSetzen(fenster, anker);
			(d.chat ? feld : zu).focus({ preventScroll: true });
		}, function () {
			if (offen !== o) { return; }
			titel.textContent = t('hilfe');
			inhalt.appendChild(el('p', 'hs-erk-erklaerung ist-fehler', t('ladefehler')));
			zu.focus({ preventScroll: true });
		});
	}

	/** Ein kleiner runder ?-Knopf, der das Fenster zu einem Thema öffnet */
	function knopf(thema, beschriftung) {
		var b = el('button', 'hs-erk-knopf', '?');
		b.type = 'button';
		var name = beschriftung ? t('hilfe') + ' – ' + beschriftung : t('hilfe');
		b.setAttribute('aria-label', name);
		b.setAttribute('title', name);
		b.setAttribute('aria-haspopup', 'dialog');
		b.setAttribute('aria-expanded', 'false');
		b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); oeffnen(b, thema); });
		return b;
	}

	window.HeimstartErklaerung = { oeffnen: oeffnen, knopf: knopf, schliessen: function () { schliessen(false); }, laden: laden };
})();
