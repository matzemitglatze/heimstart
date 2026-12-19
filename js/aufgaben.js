/*
 * Wiederkehrende Aufgaben im Chat-Fenster (heimstart 0.11.0, 19.12.2026, Wunsch von Matthias: „jeden Morgen einen Bericht über aktuelle
 * Nachrichten zur Datensicherheit“). Liste und Formular; chat.js zeigt sie in eigenen Ansichten, holt die Daten und kümmert sich um das
 * Gespräch einer Aufgabe. Texte de, en, es, fr nach der Sprache der Seite.
 *
 * Eine Aufgabe: ein Agent (nur solche mit Unterbau Nextcloud), was er jedes Mal tun soll, und wann (täglich, werktags, wöchentlich, monatlich,
 * Uhrzeit). Er arbeitet dann mit den Rechten der Person, die sie angelegt hat, aber nur mit seinen festen Rechten; das Ergebnis steht im
 * Gespräch der Aufgabe.
 */
(function () {
	'use strict';

	var TEXTE = {
		de: { aufgaben: 'Wiederkehrende Aufgaben', neu: 'Neue Aufgabe', bearbeiten: 'Aufgabe bearbeiten',
			leer: 'Noch keine wiederkehrenden Aufgaben. Ein Agent kann etwas regelmäßig für dich erledigen, zum Beispiel jeden Morgen einen Bericht über Nachrichten zu einem Thema schreiben.',
			r_taeglich: 'Täglich um {z}', r_werktags: 'Werktags um {z}', r_woechentlich: 'Jeden {t} um {z}', r_monatlich: 'Am {d}. jedes Monats um {z}',
			naechstes: 'Nächstes Mal: {w}', am_um: '{d} um {z}', heute: 'heute', morgen: 'morgen', pausiert: 'Pausiert', laeuft: 'Läuft gerade …',
			w_fehler: 'Der letzte Lauf ist gescheitert.', w_agent: 'Den Agenten dieser Aufgabe gibt es nicht mehr. Bitte einen anderen wählen.',
			w_pausiert_fehler: 'Nach drei gescheiterten Läufen pausiert.',
			jetzt: 'Jetzt ausführen', pausieren: 'Pausieren', fortsetzen: 'Fortsetzen', aendern: 'Bearbeiten', loeschen: 'Löschen',
			loeschen_frage: 'Noch einmal klicken zum Löschen. Das Gespräch mit den Ergebnissen bleibt.',
			zaehler: 'Du hast {n} von {m} möglichen Aufgaben. Ergebnisse stehen im Gespräch der Aufgabe; du bekommst eine Benachrichtigung.',
			agent: 'Agent', titel: 'Titel', titel_ph: 'Zum Beispiel: Nachrichten zur Datensicherheit', text: 'Was soll der Agent jedes Mal tun?',
			text_ph: 'Zum Beispiel: „Suche die wichtigsten Nachrichten der letzten 24 Stunden zur Datensicherheit und fasse sie in fünf kurzen Punkten mit Links zusammen.“',
			wann: 'Wann', rh_taeglich: 'Täglich', rh_werktags: 'Werktags (Montag bis Freitag)', rh_woechentlich: 'Wöchentlich', rh_monatlich: 'Monatlich',
			wochentag: 'Wochentag', monatstag: 'Tag im Monat', uhrzeit: 'Uhrzeit', anlegen: 'Anlegen', speichern: 'Speichern', abbrechen: 'Abbrechen',
			hinweis: 'Der Agent arbeitet zur eingestellten Zeit mit deinen Rechten, aber nur mit seinen festen Rechten, und fragt nichts nach. Öfter als einmal am Tag geht nicht.',
			ohne_netz: 'Dieser Agent kann nicht ins Internet. Für Nachrichten aus dem Netz wähle einen Agenten mit Internet.',
			keine_agenten: 'Es gibt noch keinen Agenten, der Aufgaben erledigen kann (der Assistent plant seine eigenen).',
			f_text_fehlt: 'Bitte beschreiben, was der Agent tun soll.', f_zu_lang: 'Ein Text ist zu lang.', f_zeit: 'Bitte eine Uhrzeit angeben.', f_tag: 'Bitte einen Tag wählen.',
			f_agent: 'Bitte einen Agenten wählen.', f_grenze: 'Mehr Aufgaben gehen nicht. Lösche zuerst eine.', f_aus: 'Wiederkehrende Aufgaben sind ausgeschaltet.',
			f_fehler: 'Das ging nicht. Bitte gleich noch einmal versuchen.', f_laeuft: 'Die Aufgabe läuft gerade schon.' },
		en: { aufgaben: 'Recurring tasks', neu: 'New task', bearbeiten: 'Edit task',
			leer: 'No recurring tasks yet. An agent can do something regularly for you, for example write a report on news about a topic every morning.',
			r_taeglich: 'Daily at {z}', r_werktags: 'Weekdays at {z}', r_woechentlich: 'Every {t} at {z}', r_monatlich: 'On day {d} of every month at {z}',
			naechstes: 'Next: {w}', am_um: '{d} at {z}', heute: 'today', morgen: 'tomorrow', pausiert: 'Paused', laeuft: 'Running …',
			w_fehler: 'The last run failed.', w_agent: 'The agent of this task no longer exists. Please choose another one.',
			w_pausiert_fehler: 'Paused after three failed runs.',
			jetzt: 'Run now', pausieren: 'Pause', fortsetzen: 'Resume', aendern: 'Edit', loeschen: 'Delete',
			loeschen_frage: 'Click again to delete. The conversation with the results stays.',
			zaehler: 'You have {n} of {m} possible tasks. Results appear in the task\'s conversation; you get a notification.',
			agent: 'Agent', titel: 'Title', titel_ph: 'For example: Data security news', text: 'What should the agent do each time?',
			text_ph: 'For example: “Search for the most important news about data security from the last 24 hours and sum it up in five short points with links.”',
			wann: 'When', rh_taeglich: 'Daily', rh_werktags: 'Weekdays (Monday to Friday)', rh_woechentlich: 'Weekly', rh_monatlich: 'Monthly',
			wochentag: 'Weekday', monatstag: 'Day of the month', uhrzeit: 'Time', anlegen: 'Create', speichern: 'Save', abbrechen: 'Cancel',
			hinweis: 'At the set time the agent works with your permissions, but only with its fixed permissions, and asks nothing. More often than once a day is not possible.',
			ohne_netz: 'This agent cannot use the internet. For news from the web, choose an agent with internet.',
			keine_agenten: 'There is no agent yet that can do tasks (the assistant plans its own).',
			f_text_fehlt: 'Please describe what the agent should do.', f_zu_lang: 'A text is too long.', f_zeit: 'Please enter a time.', f_tag: 'Please choose a day.',
			f_agent: 'Please choose an agent.', f_grenze: 'No more tasks possible. Delete one first.', f_aus: 'Recurring tasks are switched off.',
			f_fehler: 'That did not work. Please try again in a moment.', f_laeuft: 'The task is already running.' },
		es: { aufgaben: 'Tareas periódicas', neu: 'Nueva tarea', bearbeiten: 'Editar tarea',
			leer: 'Aún no hay tareas periódicas. Un agente puede hacer algo por ti con regularidad, por ejemplo escribir cada mañana un informe sobre las noticias de un tema.',
			r_taeglich: 'Cada día a las {z}', r_werktags: 'Días laborables a las {z}', r_woechentlich: 'Cada {t} a las {z}', r_monatlich: 'El día {d} de cada mes a las {z}',
			naechstes: 'Próxima vez: {w}', am_um: '{d} a las {z}', heute: 'hoy', morgen: 'mañana', pausiert: 'En pausa', laeuft: 'En curso …',
			w_fehler: 'La última ejecución falló.', w_agent: 'El agente de esta tarea ya no existe. Elige otro.',
			w_pausiert_fehler: 'En pausa tras tres ejecuciones fallidas.',
			jetzt: 'Ejecutar ahora', pausieren: 'Pausar', fortsetzen: 'Reanudar', aendern: 'Editar', loeschen: 'Eliminar',
			loeschen_frage: 'Vuelve a hacer clic para eliminar. La conversación con los resultados se queda.',
			zaehler: 'Tienes {n} de {m} tareas posibles. Los resultados aparecen en la conversación de la tarea; recibes una notificación.',
			agent: 'Agente', titel: 'Título', titel_ph: 'Por ejemplo: Noticias de seguridad de datos', text: '¿Qué debe hacer el agente cada vez?',
			text_ph: 'Por ejemplo: «Busca las noticias más importantes sobre seguridad de datos de las últimas 24 horas y resúmelas en cinco puntos cortos con enlaces.»',
			wann: 'Cuándo', rh_taeglich: 'Cada día', rh_werktags: 'Días laborables (lunes a viernes)', rh_woechentlich: 'Cada semana', rh_monatlich: 'Cada mes',
			wochentag: 'Día de la semana', monatstag: 'Día del mes', uhrzeit: 'Hora', anlegen: 'Crear', speichern: 'Guardar', abbrechen: 'Cancelar',
			hinweis: 'A la hora fijada el agente trabaja con tus permisos, pero solo con sus permisos fijos, y no pregunta nada. Más de una vez al día no es posible.',
			ohne_netz: 'Este agente no puede usar internet. Para noticias de la web, elige un agente con internet.',
			keine_agenten: 'Aún no hay ningún agente que pueda hacer tareas (el asistente planifica las suyas).',
			f_text_fehlt: 'Describe qué debe hacer el agente.', f_zu_lang: 'Un texto es demasiado largo.', f_zeit: 'Indica una hora.', f_tag: 'Elige un día.',
			f_agent: 'Elige un agente.', f_grenze: 'No caben más tareas. Elimina una primero.', f_aus: 'Las tareas periódicas están desactivadas.',
			f_fehler: 'No ha funcionado. Vuelve a intentarlo en un momento.', f_laeuft: 'La tarea ya está en curso.' },
		fr: { aufgaben: 'Tâches récurrentes', neu: 'Nouvelle tâche', bearbeiten: 'Modifier la tâche',
			leer: "Pas encore de tâche récurrente. Un agent peut faire quelque chose pour toi régulièrement, par exemple écrire chaque matin un rapport sur l'actualité d'un sujet.",
			r_taeglich: 'Chaque jour à {z}', r_werktags: 'En semaine à {z}', r_woechentlich: 'Chaque {t} à {z}', r_monatlich: 'Le {d} de chaque mois à {z}',
			naechstes: 'Prochaine fois : {w}', am_um: '{d} à {z}', heute: "aujourd'hui", morgen: 'demain', pausiert: 'En pause', laeuft: 'En cours …',
			w_fehler: 'La dernière exécution a échoué.', w_agent: "L'agent de cette tâche n'existe plus. Choisis-en un autre.",
			w_pausiert_fehler: 'En pause après trois exécutions échouées.',
			jetzt: 'Exécuter maintenant', pausieren: 'Mettre en pause', fortsetzen: 'Reprendre', aendern: 'Modifier', loeschen: 'Supprimer',
			loeschen_frage: 'Clique encore pour supprimer. La conversation avec les résultats reste.',
			zaehler: 'Tu as {n} sur {m} tâches possibles. Les résultats apparaissent dans la conversation de la tâche ; tu reçois une notification.',
			agent: 'Agent', titel: 'Titre', titel_ph: 'Par exemple : Actualité de la sécurité des données', text: "Que doit faire l'agent à chaque fois ?",
			text_ph: "Par exemple : « Cherche les actualités les plus importantes sur la sécurité des données des dernières 24 heures et résume-les en cinq points courts avec liens. »",
			wann: 'Quand', rh_taeglich: 'Chaque jour', rh_werktags: 'En semaine (lundi à vendredi)', rh_woechentlich: 'Chaque semaine', rh_monatlich: 'Chaque mois',
			wochentag: 'Jour de la semaine', monatstag: 'Jour du mois', uhrzeit: 'Heure', anlegen: 'Créer', speichern: 'Enregistrer', abbrechen: 'Annuler',
			hinweis: "À l'heure choisie, l'agent travaille avec tes droits, mais seulement avec ses droits fixes, et ne pose pas de questions. Plus d'une fois par jour n'est pas possible.",
			ohne_netz: "Cet agent ne peut pas aller sur internet. Pour l'actualité du web, choisis un agent avec internet.",
			keine_agenten: "Il n'y a pas encore d'agent qui puisse faire des tâches (l'assistant planifie les siennes).",
			f_text_fehlt: "Décris ce que l'agent doit faire.", f_zu_lang: 'Un texte est trop long.', f_zeit: 'Indique une heure.', f_tag: 'Choisis un jour.',
			f_agent: 'Choisis un agent.', f_grenze: "Plus de tâche possible. Supprime-en une d'abord.", f_aus: 'Les tâches récurrentes sont désactivées.',
			f_fehler: "Cela n'a pas marché. Réessaie dans un instant.", f_laeuft: 'La tâche est déjà en cours.' }
	};
	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	var LOCALE = { de: 'de-DE', en: 'en-GB', es: 'es-ES', fr: 'fr-FR' }[SPRACHE] || 'de-DE';
	function t(k) {
		var tab = TEXTE[SPRACHE] || TEXTE.de;
		return String(tab[k] !== undefined ? tab[k] : TEXTE.de[k]);
	}
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}
	function ersetze(text, werte) {
		return String(text).replace(/\{(\w)\}/g, function (m, k) { return werte[k] !== undefined ? String(werte[k]) : m; });
	}

	// 5. Januar 2026 war ein Montag: Wochentag 1–7 (ISO) → Name in der Sprache der Seite
	function wochentag(n) {
		return new Date(2026, 0, 4 + n).toLocaleDateString(LOCALE, { weekday: 'long' });
	}
	function rhythmusText(a) {
		return ersetze(t('r_' + (a.rhythmus || 'taeglich')), { z: a.zeit || '', t: a.rhythmus === 'woechentlich' ? wochentag(a.tag || 1) : '', d: a.tag || 1 });
	}
	function naechsterText(ts) {
		if (!ts) { return ''; }
		var d = new Date(ts * 1000), heute = new Date();
		var anfang = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
		var tage = Math.round((anfang(d) - anfang(heute)) / 86400000);
		var tag = tage === 0 ? t('heute') : (tage === 1 ? t('morgen') : d.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'numeric' }));
		return ersetze(t('am_um'), { d: tag, z: d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }) });
	}
	/** Zeile unter dem Titel: Rhythmus und nächstes Mal (oder Pausiert / Läuft) */
	function stand(a) {
		var teile = [rhythmusText(a)];
		if (a.laeuft) { teile.push(t('laeuft')); } else if (!a.aktiv) { teile.push(t('pausiert')); } else if (a.naechster) { teile.push(ersetze(t('naechstes'), { w: naechsterText(a.naechster) })); }
		return teile.join(' · ');
	}

	/**
	 * Liste der Aufgaben.
	 * o: aufgaben, max, agentVon(id), symbol(agent), ikon(titel, name, tat), oeffnen(aufgabe) (ihr Gespräch), bearbeiten(aufgabe|null), jetzt(aufgabe),
	 *    aktiv(aufgabe, an), loeschen(aufgabe), kannAnlegen (es gibt Agenten für Aufgaben)
	 */
	function liste(box, o) {
		box.textContent = '';
		var anzahl = o.aufgaben.length;
		if (anzahl < o.max && o.kannAnlegen) {
			var neu = el('button', 'hs-chat-agent-neu hs-au-neu');
			neu.type = 'button';
			neu.appendChild(el('span', 'hs-au-plus', '+'));
			neu.appendChild(el('span', '', t('neu')));
			neu.addEventListener('click', function () { o.bearbeiten(null); });
			box.appendChild(neu);
		}
		if (!anzahl) {
			box.appendChild(el('div', 'hs-chat-liste-leer', t('leer')));
			if (!o.kannAnlegen) { box.appendChild(el('div', 'hs-chat-hinweis', t('keine_agenten'))); }
			return;
		}
		o.aufgaben.forEach(function (a) {
			var ag = o.agentVon(a.agent);
			var zeile = el('div', 'hs-chat-zeile hs-au-zeile' + (a.aktiv ? '' : ' ist-pausiert'));
			var haupt = el('button', 'hs-chat-zeile-haupt hs-au-haupt');
			haupt.type = 'button';
			haupt.appendChild(ag ? o.symbol(ag) : el('span', 'hs-au-ohne'));
			var text = el('span', 'hs-au-text');
			text.appendChild(el('span', 'hs-chat-zeile-titel', a.titel));
			text.appendChild(el('span', 'hs-au-stand', stand(a)));
			var warnung = !ag || a.letzterStatus === 'agent_fehlt' ? t('w_agent') : (a.fehler > 0 ? (a.aktiv ? t('w_fehler') : t('w_pausiert_fehler')) : '');
			if (warnung) { text.appendChild(el('span', 'hs-au-warnung', warnung)); }
			haupt.appendChild(text);
			haupt.addEventListener('click', function () { if (a.chat) { o.oeffnen(a); } else { o.bearbeiten(a); } });
			zeile.appendChild(haupt);
			var aktionen = el('span', 'hs-chat-zeile-aktionen hs-au-aktionen');
			if (ag && !a.laeuft) { aktionen.appendChild(o.ikon(t('jetzt'), 'abspielen', function () { o.jetzt(a); })); }
			aktionen.appendChild(o.ikon(a.aktiv ? t('pausieren') : t('fortsetzen'), a.aktiv ? 'pause' : 'weiter', function () { o.aktiv(a, !a.aktiv); }));
			aktionen.appendChild(o.ikon(t('aendern'), 'stift', function () { o.bearbeiten(a); }));
			var weg = o.ikon(t('loeschen'), 'loeschen', function () {
				if (!weg.classList.contains('ist-scharf')) {
					weg.classList.add('ist-scharf');
					weg.setAttribute('title', t('loeschen_frage'));
					weg.setAttribute('aria-label', t('loeschen_frage'));
					setTimeout(function () { weg.classList.remove('ist-scharf'); weg.setAttribute('title', t('loeschen')); weg.setAttribute('aria-label', t('loeschen')); }, 4000);
					return;
				}
				o.loeschen(a);
			});
			aktionen.appendChild(weg);
			zeile.appendChild(aktionen);
			box.appendChild(zeile);
		});
		box.appendChild(el('div', 'hs-chat-hinweis', ersetze(t('zaehler'), { n: anzahl, m: o.max })));
	}

	/**
	 * Formular für eine Aufgabe.
	 * o: aufgabe (null: neu), agenten (nur Unterbau Nextcloud), agent (Vorgabe bei neu), speichern(daten) → Promise (wirft Fehlerkennung), abbrechen()
	 */
	function formular(box, o) {
		var a = o.aufgabe;
		box.textContent = '';
		var form = el('form', 'hs-ag-form hs-au-form');
		form.noValidate = true;
		if (!o.agenten.length) {
			form.appendChild(el('p', 'hs-ag-hinweis', t('keine_agenten')));
			box.appendChild(form);
			return;
		}
		function feld(name, eingabe, cls) {
			var f = el('label', 'hs-ag-feld' + (cls ? ' ' + cls : ''));
			f.appendChild(el('span', 'hs-ag-feldname', name));
			f.appendChild(eingabe);
			form.appendChild(f);
			return f;
		}
		var agentWahl = el('select');
		o.agenten.forEach(function (ag) { var op = el('option', '', ag.name); op.value = String(ag.id); agentWahl.appendChild(op); });
		var start = a ? a.agent : o.agent;
		agentWahl.value = String(o.agenten.some(function (ag) { return ag.id === start; }) ? start : o.agenten[0].id);
		feld(t('agent'), agentWahl);
		var ohneNetz = el('p', 'hs-ag-hinweis hs-ag-warnung', t('ohne_netz'));
		form.appendChild(ohneNetz);
		function netzPruefen() {
			var ag = null;
			o.agenten.forEach(function (x) { if (String(x.id) === agentWahl.value) { ag = x; } });
			ohneNetz.hidden = !ag || (ag.internet && ag.internet !== 'aus');
		}
		agentWahl.addEventListener('change', netzPruefen);
		netzPruefen();

		var titel = el('input');
		titel.type = 'text';
		titel.maxLength = 80;
		titel.placeholder = t('titel_ph');
		titel.value = a ? a.titel : '';
		feld(t('titel'), titel);
		var text = el('textarea');
		text.maxLength = 2000;
		text.placeholder = t('text_ph');
		text.value = a ? a.text : '';
		feld(t('text'), text);

		var wann = el('fieldset', 'hs-ag-block hs-au-wann');
		wann.appendChild(el('legend', 'hs-ag-feldname', t('wann')));
		var reihe = el('div', 'hs-au-reihe');
		var rhythmus = el('select');
		rhythmus.setAttribute('aria-label', t('wann'));
		['taeglich', 'werktags', 'woechentlich', 'monatlich'].forEach(function (r) { var op = el('option', '', t('rh_' + r)); op.value = r; rhythmus.appendChild(op); });
		rhythmus.value = a ? a.rhythmus : 'taeglich';
		var wtag = el('select');
		wtag.setAttribute('aria-label', t('wochentag'));
		for (var i = 1; i <= 7; i++) { var w = el('option', '', wochentag(i)); w.value = String(i); wtag.appendChild(w); }
		var mtag = el('select');
		mtag.setAttribute('aria-label', t('monatstag'));
		for (var j = 1; j <= 28; j++) { var m = el('option', '', j + '.'); m.value = String(j); mtag.appendChild(m); }
		wtag.value = a && a.rhythmus === 'woechentlich' ? String(a.tag) : String(((new Date().getDay() + 6) % 7) + 1);
		mtag.value = a && a.rhythmus === 'monatlich' ? String(a.tag) : '1';
		var zeit = el('input');
		zeit.type = 'time';
		zeit.step = 60;
		zeit.setAttribute('aria-label', t('uhrzeit'));
		zeit.value = a ? a.zeit : '07:00';
		[rhythmus, wtag, mtag, zeit].forEach(function (x) { reihe.appendChild(x); });
		wann.appendChild(reihe);
		form.appendChild(wann);
		function tagZeigen() { wtag.hidden = rhythmus.value !== 'woechentlich'; mtag.hidden = rhythmus.value !== 'monatlich'; }
		rhythmus.addEventListener('change', tagZeigen);
		tagZeigen();

		form.appendChild(el('p', 'hs-ag-hinweis', t('hinweis')));
		var meldung = el('p', 'hs-ag-meldung');
		meldung.setAttribute('role', 'alert');
		form.appendChild(meldung);
		var knoepfe = el('div', 'hs-ag-knoepfe');
		var ok = el('button', 'hs-ag-knopf hs-ag-primaer', a ? t('speichern') : t('anlegen'));
		ok.type = 'submit';
		var ab = el('button', 'hs-ag-knopf', t('abbrechen'));
		ab.type = 'button';
		ab.addEventListener('click', function () { o.abbrechen(); });
		knoepfe.appendChild(ok);
		knoepfe.appendChild(ab);
		form.appendChild(knoepfe);
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			meldung.textContent = '';
			if (!text.value.trim()) { meldung.textContent = t('f_text_fehlt'); text.focus(); return; }
			if (!/^\d{1,2}:\d{2}$/.test(zeit.value)) { meldung.textContent = t('f_zeit'); zeit.focus(); return; }
			var r = rhythmus.value;
			var daten = { agent: parseInt(agentWahl.value, 10), titel: titel.value.trim(), text: text.value.trim(), rhythmus: r,
				tag: r === 'woechentlich' ? parseInt(wtag.value, 10) : (r === 'monatlich' ? parseInt(mtag.value, 10) : 0), zeit: zeit.value };
			ok.disabled = true;
			o.speichern(daten).catch(function (fehler) {
				ok.disabled = false;
				meldung.textContent = TEXTE.de['f_' + fehler] !== undefined ? t('f_' + fehler) : t('f_fehler');
			});
		});
		box.appendChild(form);
		setTimeout(function () { (a ? titel : text).focus({ preventScroll: true }); }, 50);
	}

	window.HeimstartAufgaben = { liste: liste, formular: formular, rhythmusText: rhythmusText, naechsterText: naechsterText, stand: stand, text: t };
})();
