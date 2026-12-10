/*
 * Startseite (Dashboard) im Stil von somethingwithai.net: Begrüßung, darunter der Assistent, darunter
 * die Apps (Kalender, Talk, Dateien …) als bunte Symbole.
 *
 * Die Apps kommen aus der Navigation von Nextcloud (Initial State "core/apps"), in der
 * Reihenfolge des Nutzers. Man kann sie verschieben: mit der Maus ziehen, auf dem Handy
 * gedrückt halten und ziehen, mit der Tastatur Alt + Pfeil. Die neue Reihenfolge speichert
 * das Skript dort, wo Nextcloud sie selbst ablegt (Nutzer-Einstellung core/apporder, wie
 * unter Einstellungen → Design → Navigationsleiste). Sie gilt damit auch für das App-Menü
 * oben und auf allen Geräten. Das Dashboard bleibt darin immer vorne, denn die erste App
 * dieser Liste öffnet Nextcloud nach der Anmeldung.
 *
 * Die Dashboard-Widgets (.panels) und der Knopf "Anpassen" werden ausgeblendet, solange die
 * Leiste steht (Klasse hs-aktiv am body). Fällt das Skript aus, sieht man das normale
 * Dashboard. Die Chat-Leiste (kichat.js) setzt sich in den Platz .hs-ki-platz.
 */
(function () {
	'use strict';

	// Texte in der Sprache des Kontos (Nextcloud setzt <html lang>); seit 9.12.2026 auch für die Mandanten
	var TEXTE = {
		de: { fehler: 'Die Reihenfolge der Apps ließ sich nicht speichern.', leiste: 'Apps (verschieben: ziehen, oder Alt + Pfeiltaste)', quelle: 'Quelltext dieser Startseite (AGPL)' },
		en: { fehler: 'The order of the apps could not be saved.', leiste: 'Apps (move: drag, or Alt + arrow key)', quelle: 'Source code of this start page (AGPL)' },
		es: { fehler: 'No se pudo guardar el orden de las aplicaciones.', leiste: 'Aplicaciones (mover: arrastrar, o Alt + flecha)', quelle: 'Código fuente de esta página de inicio (AGPL)' },
		fr: { fehler: "L'ordre des applications n'a pas pu être enregistré.", leiste: 'Applications (déplacer : glisser, ou Alt + flèche)', quelle: "Code source de cette page d'accueil (AGPL)" }
	};
	function t(schluessel) {
		var tabelle = TEXTE[String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase()] || TEXTE.de;
		return tabelle[schluessel];
	}

	// Farbverlauf je App (wie bis 7.12.2026 im Launchpad)
	var FARBEN = {
		spreed:   'linear-gradient(160deg,#7b7bff,#4f46e5)',
		files:    'linear-gradient(160deg,#52b6ff,#0a7aff)',
		photos:   'linear-gradient(160deg,#5be37d,#1fb85a)',
		activity: 'linear-gradient(160deg,#ff6a8d,#ff2d55)',
		mail:     'linear-gradient(160deg,#5ac8fa,#007aff)',
		contacts: 'linear-gradient(160deg,#ffb340,#ff8a00)',
		calendar: 'linear-gradient(160deg,#ff6b5e,#ff3b30)',
		music:    'linear-gradient(160deg,#ff7a9c,#e0245e)',
		tasks:    'linear-gradient(160deg,#52d1e8,#0a9fc2)',
		office:   'linear-gradient(160deg,#ffd84d,#ff9f0a)',
		deck:     'linear-gradient(160deg,#6ee7b7,#059669)',
		forms:    'linear-gradient(160deg,#c084fc,#7c3aed)',
		tables:   'linear-gradient(160deg,#94a3b8,#475569)',
		whiteboard: 'linear-gradient(160deg,#fda4af,#f43f5e)',
		notes:    'linear-gradient(160deg,#ffe066,#f5b800)'
	};
	var REST = [
		'linear-gradient(160deg,#c084fc,#7c3aed)',
		'linear-gradient(160deg,#6ee7b7,#059669)',
		'linear-gradient(160deg,#fda4af,#f43f5e)',
		'linear-gradient(160deg,#5ac8fa,#007aff)'
	];

	var leiste = null, buehne = null;
	var alleApps = [];         // alle Navigations-Einträge (für das Speichern, inkl. Dashboard)
	var zieh = null;           // laufendes Verschieben
	var geradeGezogen = false; // Klick nach dem Ziehen nicht als Öffnen werten

	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	function farbe(id) {
		if (FARBEN[id]) { return FARBEN[id]; }
		var h = 0;
		for (var i = 0; i < id.length; i++) { h = (h * 31 + id.charCodeAt(i)) >>> 0; }
		return REST[h % REST.length];
	}

	function appsLesen() {
		var feld = document.getElementById('initial-state-core-apps');
		if (!feld) { return []; }
		try {
			var roh = JSON.parse(decodeURIComponent(escape(atob(feld.value))));
			return Object.keys(roh).map(function (k) { return roh[k]; })
				.filter(function (a) { return a && a.type === 'link' && a.href; })
				.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
		} catch (e) {
			return [];
		}
	}

	// ---------- Speichern (wie die Einstellungsseite von Nextcloud) ----------
	function speichern() {
		var ids = Array.prototype.map.call(leiste.children, function (k) { return k.getAttribute('data-app'); });
		var vorne = alleApps.filter(function (a) { return a.id === 'dashboard'; });
		var nachId = {};
		alleApps.forEach(function (a) { nachId[a.id] = a; });
		var reihe = vorne.concat(ids.map(function (id) { return nachId[id]; }).filter(Boolean));
		var wert = {};
		reihe.forEach(function (a, i) { wert[a.id] = { order: i, app: a.app || a.id }; });

		var webroot = (window.OC && OC.webroot) || '';
		var token = (window.OC && OC.requestToken) || document.head.getAttribute('data-requesttoken') || '';
		return fetch(webroot + '/ocs/v2.php/apps/provisioning_api/api/v1/config/users/core/apporder', {
			method: 'POST',
			credentials: 'same-origin',
			headers: { 'OCS-APIRequest': 'true', 'requesttoken': token, 'Accept': 'application/json', 'Content-Type': 'application/json' },
			body: JSON.stringify({ configValue: JSON.stringify(wert) })
		}).then(function (r) {
			if (!r.ok) { throw new Error('HTTP ' + r.status); }
		}).catch(function () {
			if (window.OCP && OCP.Toast) { OCP.Toast.error(t('fehler')); }
		});
	}

	// ---------- Weiches Nachrücken der anderen Symbole (FLIP) ----------
	function nachruecken(aendern) {
		var kinder = Array.prototype.slice.call(leiste.children);
		var vorher = kinder.map(function (k) { return k.getBoundingClientRect(); });
		aendern();
		kinder.forEach(function (k, i) {
			var n = k.getBoundingClientRect();
			var dx = vorher[i].left - n.left, dy = vorher[i].top - n.top;
			if (!dx && !dy) { return; }
			k.style.animation = 'none';
			k.style.transition = 'none';
			k.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
			void k.offsetWidth;
			k.style.transition = 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)';
			k.style.transform = '';
		});
	}

	// ---------- Ziehen mit Maus und Finger ----------
	function ziehStart(e, link) {
		if (e.button !== undefined && e.button !== 0) { return; }
		if (zieh) { return; }
		zieh = {
			link: link, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
			aktiv: false, timer: null, maus: e.pointerType === 'mouse', geist: null, reihe: null
		};
		if (!zieh.maus) {
			// Finger: erst nach kurzem Halten, sonst würde jedes Wischen zum Ziehen
			zieh.timer = setTimeout(function () { if (zieh && !zieh.aktiv) { aktivieren(); } }, 380);
		}
		document.addEventListener('pointermove', ziehBewegen);
		document.addEventListener('pointerup', ziehEnde);
		document.addEventListener('pointercancel', ziehAbbruch);
	}

	function aktivieren() {
		var link = zieh.link;
		var r = link.getBoundingClientRect();
		zieh.aktiv = true;
		zieh.reihe = Array.prototype.map.call(leiste.children, function (k) { return k.getAttribute('data-app'); }).join(',');
		zieh.dx = zieh.x0 - r.left;
		zieh.dy = zieh.y0 - r.top;

		var geist = el('div', 'hs-geist');
		geist.appendChild(link.querySelector('.hs-symbol').cloneNode(true));
		geist.appendChild(link.querySelector('.hs-name').cloneNode(true));
		geist.style.width = r.width + 'px';
		geist.style.left = r.left + 'px';
		geist.style.top = r.top + 'px';
		document.body.appendChild(geist);
		zieh.geist = geist;
		void geist.offsetWidth;
		geist.classList.add('ist-gehoben');

		link.classList.add('hs-platz');
		document.body.classList.add('hs-ziehen');
		if (!zieh.maus && navigator.vibrate) { navigator.vibrate(8); }
		folgen();
	}

	// Platz eines Symbols ohne die laufende Animation (FLIP verschiebt es per transform zum Endplatz)
	function endplatz(k) {
		var r = k.getBoundingClientRect();
		var m = getComputedStyle(k).transform;
		if (!m || m === 'none' || !window.DOMMatrixReadOnly) { return r; }
		var d = new DOMMatrixReadOnly(m);
		return { left: r.left - d.m41, top: r.top - d.m42, width: r.width, height: r.height };
	}

	function folgen() {
		zieh.geist.style.transform = 'translate(' + (zieh.x - zieh.x0) + 'px,' + (zieh.y - zieh.y0) + 'px)';
		// Ziel nach den Endplätzen suchen, nicht mit elementFromPoint: Sonst gleitet ein gerade verschobenes Symbol
		// während seiner Animation wieder unter den Zeiger und wird zurückgetauscht (Zappeln, Matthias 10.12.2026).
		// Nur der innere Bereich zählt (20 % Rand), damit an der Grenze zweier Symbole nichts hin und her springt.
		var kinder = Array.prototype.slice.call(leiste.children);
		var ziel = null;
		for (var i = 0; i < kinder.length && !ziel; i++) {
			if (kinder[i] === zieh.link) { continue; }
			var r = endplatz(kinder[i]), rx = r.width * 0.2, ry = r.height * 0.2;
			if (zieh.x > r.left + rx && zieh.x < r.left + r.width - rx && zieh.y > r.top + ry && zieh.y < r.top + r.height - ry) {
				ziel = kinder[i];
			}
		}
		if (!ziel) { return; }
		var von = kinder.indexOf(zieh.link), nach = kinder.indexOf(ziel);
		nachruecken(function () {
			leiste.insertBefore(zieh.link, nach > von ? ziel.nextSibling : ziel);
		});
	}

	function ziehBewegen(e) {
		if (!zieh) { return; }
		zieh.x = e.clientX;
		zieh.y = e.clientY;
		var weg = Math.abs(zieh.x - zieh.x0) + Math.abs(zieh.y - zieh.y0);
		if (!zieh.aktiv) {
			if (zieh.maus && weg > 6) { aktivieren(); }
			else if (!zieh.maus && weg > 10) { ziehAbbruch(); }  // Finger wischt: Seite rollen lassen
			return;
		}
		e.preventDefault();
		folgen();
	}

	function aufraeumen() {
		document.removeEventListener('pointermove', ziehBewegen);
		document.removeEventListener('pointerup', ziehEnde);
		document.removeEventListener('pointercancel', ziehAbbruch);
		if (zieh && zieh.timer) { clearTimeout(zieh.timer); }
	}

	function ziehEnde() {
		if (!zieh) { return; }
		aufraeumen();
		var z = zieh;
		zieh = null;
		if (!z.aktiv) { return; }
		geradeGezogen = true;
		setTimeout(function () { geradeGezogen = false; }, 50);

		// Geist gleitet auf seinen neuen Platz
		var r = z.link.getBoundingClientRect();
		var basisLinks = parseFloat(z.geist.style.left), basisOben = parseFloat(z.geist.style.top);
		z.geist.classList.remove('ist-gehoben');
		z.geist.classList.add('ist-landet');
		z.geist.style.transform = 'translate(' + (r.left - basisLinks) + 'px,' + (r.top - basisOben) + 'px)';
		setTimeout(function () {
			z.geist.remove();
			z.link.classList.remove('hs-platz');
			document.body.classList.remove('hs-ziehen');
		}, 260);

		var neu = Array.prototype.map.call(leiste.children, function (k) { return k.getAttribute('data-app'); }).join(',');
		if (neu !== z.reihe) { speichern(); }
	}

	function ziehAbbruch() {
		if (!zieh) { return; }
		var z = zieh;
		if (z.aktiv) { ziehEnde(); return; }
		aufraeumen();
		zieh = null;
	}

	// Tastatur: Alt + Pfeil links/rechts verschiebt die App mit dem Fokus
	function taste(e, link) {
		if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) { return; }
		e.preventDefault();
		var nachbar = e.key === 'ArrowLeft' ? link.previousElementSibling : link.nextElementSibling;
		if (!nachbar) { return; }
		nachruecken(function () {
			leiste.insertBefore(link, e.key === 'ArrowLeft' ? nachbar : nachbar.nextSibling);
		});
		link.focus();
		speichern();
	}

	// ---------- Aufbau ----------
	function baue() {
		alleApps = appsLesen();
		var apps = alleApps.filter(function (a) { return a.id !== 'dashboard'; });
		if (!apps.length) { return false; }

		buehne = el('div', 'hs-buehne');
		buehne.id = 'hs-buehne';
		buehne.appendChild(el('div', 'hs-ki-platz'));

		leiste = el('nav', 'hs-apps');
		leiste.setAttribute('aria-label', t('leiste'));
		apps.forEach(function (a, i) {
			var link = el('a', 'hs-app');
			link.href = a.href;
			link.draggable = false;
			link.setAttribute('data-app', a.id);
			link.style.setProperty('--i', String(i));
			var symbol = el('span', 'hs-symbol');
			symbol.style.setProperty('--hs-grad', farbe(a.id));
			var glyphe = el('span', 'hs-glyphe');
			glyphe.style.setProperty('--hs-icon', 'url("' + a.icon + '")');
			symbol.appendChild(glyphe);
			link.appendChild(symbol);
			link.appendChild(el('span', 'hs-name', a.name));
			link.addEventListener('pointerdown', function (e) { ziehStart(e, link); });
			link.addEventListener('click', function (e) { if (geradeGezogen) { e.preventDefault(); } });
			link.addEventListener('keydown', function (e) { taste(e, link); });
			link.addEventListener('animationend', function () { link.style.animation = 'none'; });
			leiste.appendChild(link);
		});
		// Lang drücken öffnet sonst das Kontextmenü (Handy) bzw. zieht den Link heraus
		leiste.addEventListener('contextmenu', function (e) { if (zieh || e.pointerType !== 'mouse') { e.preventDefault(); } });
		leiste.addEventListener('dragstart', function (e) { e.preventDefault(); });
		// Während des Ziehens mit dem Finger nicht die Seite rollen
		leiste.addEventListener('touchmove', function (e) { if (zieh && zieh.aktiv) { e.preventDefault(); } }, { passive: false });

		buehne.appendChild(leiste);
		// AGPL: Wer die Seite im Netz nutzt, bekommt den Quelltext dieser App (Link klein unter den Apps)
		var quelle = el('a', 'hs-quelle', t('quelle'));
		quelle.href = 'https://github.com/matzemitglatze/heimstart';
		quelle.target = '_blank';
		quelle.rel = 'noopener noreferrer';
		buehne.appendChild(quelle);
		return true;
	}

	// Vue zeichnet das Dashboard neu; die Bühne bei Bedarf wieder einhängen (nach der Begrüßung)
	function einhaengen() {
		var host = document.querySelector('#app-dashboard');
		if (!host || !buehne) { return; }
		if (!buehne.isConnected) {
			var gruss = host.querySelector(':scope > h2');
			host.insertBefore(buehne, gruss ? gruss.nextSibling : host.firstChild);
		}
		document.body.classList.add('hs-aktiv');
	}

	// ---------- Ladeanimation (apps.css: body::before/::after) bis alles da ist ----------
	// Wunsch von Matthias (10.12.2026): erst alles laden, dann zeigen, wie auf somethingwithai.net. Gewartet wird auf
	// Schrift, Seite, Symbole der Apps, die Begrüßung (Vue zeichnet sie nach) und die Chat-Leiste (kichat.js meldet
	// sich mit dem Ereignis hs-ki-bereit). Spätestens nach 6 s geht es trotzdem los; fällt das Skript ganz aus,
	// nimmt das CSS die Abdeckung nach 8 s selbst weg.
	function bereit() { document.body.classList.add('hs-bereit'); }

	function warteAuf(pruefen) {
		return new Promise(function (fertig) {
			if (pruefen()) { fertig(); return; }
			var uhr = setInterval(function () { if (pruefen()) { clearInterval(uhr); fertig(); } }, 50);
		});
	}

	function aufAllesWarten() {
		var warten = [];
		if (document.fonts && document.fonts.ready) { warten.push(document.fonts.ready); }
		if (document.readyState !== 'complete') {
			warten.push(new Promise(function (r) { window.addEventListener('load', r, { once: true }); }));
		}
		alleApps.forEach(function (a) {
			if (!a.icon) { return; }
			warten.push(new Promise(function (r) { var bild = new Image(); bild.onload = bild.onerror = r; bild.src = a.icon; }));
		});
		warten.push(warteAuf(function () { return document.querySelector('#app-dashboard > h2'); }));
		warten.push(new Promise(function (r) {
			if (window.hsKiBereit) { r(); } else { document.addEventListener('hs-ki-bereit', r, { once: true }); }
		}));
		Promise.all(warten).then(bereit, bereit);
		setTimeout(bereit, 6000);
	}

	function start() {
		if (!baue()) { bereit(); return; }
		einhaengen();
		var wurzel = document.getElementById('content') || document.body;
		new MutationObserver(einhaengen).observe(wurzel, { childList: true, subtree: true });
		aufAllesWarten();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', start);
	} else {
		start();
	}
})();
