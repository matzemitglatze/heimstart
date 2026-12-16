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
 * Einrichten (15.12.2026, Wünsche von Matthias): Ein Symbol auf den Mülleimer ziehen, der beim Ziehen erscheint, blendet es aus
 * (Tabellen, Aktivität, Fotos und Musik sind von Anfang an ausgeblendet). Das „+“ hinter den Symbolen holt Ausgeblendetes
 * zurück und bietet Verknüpfungen an: neues Textdokument, Tabelle, Präsentation (Euro-Office) und Whiteboard. Ein Symbol auf ein
 * anderes ziehen und kurz halten macht daraus eine Gruppe (wie auf dem iPhone); ein Klick öffnet sie, ein Symbol aus dem Fenster
 * ziehen löst es aus der Gruppe. Das alles speichert POST /apps/heimstart/layout je Konto (LayoutController.php).
 *
 * Die Dashboard-Widgets (.panels) und der Knopf "Anpassen" werden ausgeblendet, solange die
 * Leiste steht (Klasse hs-aktiv am body). Fällt das Skript aus, sieht man das normale
 * Dashboard. Die Chat-Leiste (kichat.js) setzt sich in den Platz .hs-ki-platz.
 */
(function () {
	'use strict';

	// Texte in der Sprache des Kontos (Nextcloud setzt <html lang>); seit 9.12.2026 auch für die Mandanten
	var TEXTE = {
		de: { fehler: 'Die Reihenfolge der Apps ließ sich nicht speichern.', leiste: 'Apps (verschieben: ziehen, oder Alt + Pfeiltaste)', quelle: 'Quelltext dieser Startseite (AGPL)',
			plus: 'Hinzufügen', muell: 'Zum Ausblenden hierher ziehen', panel: 'Symbole hinzufügen', leer: 'Alles ist schon da.', gruppe: 'Gruppe', office: 'Office',
			text: 'Text', tabelle: 'Tabelle', praesentation: 'Präsentation', whiteboard: 'Whiteboard', zu: 'Schließen',
			neu_text: 'Neues Dokument', neu_tabelle: 'Neue Tabelle', neu_praesentation: 'Neue Präsentation', neu_whiteboard: 'Neues Whiteboard',
			anlegen_fehler: 'Das Dokument ließ sich nicht anlegen.', gruppenname: 'Name der Gruppe', neu_titel: 'Neu anlegen', apps_titel: 'Apps' },
		en: { fehler: 'The order of the apps could not be saved.', leiste: 'Apps (move: drag, or Alt + arrow key)', quelle: 'Source code of this start page (AGPL)',
			plus: 'Add', muell: 'Drag here to hide', panel: 'Add icons', leer: 'Everything is already here.', gruppe: 'Group', office: 'Office',
			text: 'Text', tabelle: 'Spreadsheet', praesentation: 'Presentation', whiteboard: 'Whiteboard', zu: 'Close',
			neu_text: 'New document', neu_tabelle: 'New spreadsheet', neu_praesentation: 'New presentation', neu_whiteboard: 'New whiteboard',
			anlegen_fehler: 'The document could not be created.', gruppenname: 'Group name', neu_titel: 'Create new', apps_titel: 'Apps' },
		es: { fehler: 'No se pudo guardar el orden de las aplicaciones.', leiste: 'Aplicaciones (mover: arrastrar, o Alt + flecha)', quelle: 'Código fuente de esta página de inicio (AGPL)',
			plus: 'Añadir', muell: 'Arrastra aquí para ocultar', panel: 'Añadir iconos', leer: 'Ya está todo aquí.', gruppe: 'Grupo', office: 'Office',
			text: 'Texto', tabelle: 'Hoja de cálculo', praesentation: 'Presentación', whiteboard: 'Pizarra', zu: 'Cerrar',
			neu_text: 'Documento nuevo', neu_tabelle: 'Hoja de cálculo nueva', neu_praesentation: 'Presentación nueva', neu_whiteboard: 'Pizarra nueva',
			anlegen_fehler: 'No se pudo crear el documento.', gruppenname: 'Nombre del grupo', neu_titel: 'Crear nuevo', apps_titel: 'Aplicaciones' },
		fr: { fehler: "L'ordre des applications n'a pas pu être enregistré.", leiste: 'Applications (déplacer : glisser, ou Alt + flèche)', quelle: "Code source de cette page d'accueil (AGPL)",
			plus: 'Ajouter', muell: 'Glisser ici pour masquer', panel: 'Ajouter des icônes', leer: 'Tout est déjà là.', gruppe: 'Groupe', office: 'Office',
			text: 'Texte', tabelle: 'Tableur', praesentation: 'Présentation', whiteboard: 'Tableau blanc', zu: 'Fermer',
			neu_text: 'Nouveau document', neu_tabelle: 'Nouveau tableur', neu_praesentation: 'Nouvelle présentation', neu_whiteboard: 'Nouveau tableau blanc',
			anlegen_fehler: "Le document n'a pas pu être créé.", gruppenname: 'Nom du groupe', neu_titel: 'Créer', apps_titel: 'Applications' }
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

	var STANDARD_VERSTECKT = ['tables', 'activity', 'photos', 'music'];   // von Anfang an ausgeblendet, über „+“ wieder da

	// Zeichen für Verknüpfungen und Bedienelemente (Masken: weiß auf dem Farbverlauf des Symbols)
	function svgMaske(pfad) {
		return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path fill-rule='evenodd' d='" + pfad + "'/></svg>") + '")';
	}
	var PFADE = {
		text: 'M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V8h4.5L13 3.5zM8 12h8v1.6H8V12zm0 3.4h8V17H8v-1.6zM8 8.6h3v1.6H8V8.6z',
		tabelle: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm1 5v4h6V8H5zm8 0v4h6V8h-6zM5 14v4h6v-4H5zm8 0v4h6v-4h-6z',
		praesentation: 'M3 4h18v12H3V4zm2 2v8h14V6H5zm4.5 1.8l5 2.2-5 2.2V7.8zM8 18h8v2H8v-2z',
		whiteboard: 'M3 3h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm1 2v10h16V5H4zm3 8l3-4 2 2 3-4 2 3v3H7zM8 18h8v2H8v-2z',
		plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z',
		muell: 'M9 3h6l1 1h4v2H4V4h4l1-1zM6 8h12l-1 12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8zm4 2v9h1.6v-9H10zm3.4 0v9H15v-9h-1.6z'
	};
	// Verknüpfungen: neues Dokument anlegen und öffnen (Euro-Office legt .docx/.xlsx/.pptx an, das Whiteboard eine .whiteboard-Datei)
	var X_TYPEN = {
		text:          { endung: 'docx', farbe: 'linear-gradient(160deg,#5aa0ff,#1f5fd6)', braucht: 'eurooffice' },
		tabelle:       { endung: 'xlsx', farbe: 'linear-gradient(160deg,#4cd68a,#17924f)', braucht: 'eurooffice' },
		praesentation: { endung: 'pptx', farbe: 'linear-gradient(160deg,#ffa24d,#e5571f)', braucht: 'eurooffice' },
		whiteboard:    { endung: 'whiteboard', farbe: 'linear-gradient(160deg,#ff8fb1,#e03d73)', braucht: 'whiteboard' }
	};

	var leiste = null, buehne = null;
	var alleApps = [];         // alle Navigations-Einträge (für das Speichern, inkl. Dashboard)
	var appsNachId = {};
	var moeglich = { eurooffice: false, whiteboard: false };
	// Was das Konto eingerichtet hat: Reihenfolge der Symbole (App-Kennung, „x:<Art>“ für Verknüpfungen, „g:<Nr>“ für Gruppen),
	// ausgeblendete Apps und die Gruppen mit ihren Mitgliedern
	var modell = { reihe: [], versteckt: [], gruppen: [] };
	var zieh = null;           // laufendes Verschieben
	var geradeGezogen = false; // Klick nach dem Ziehen nicht als Öffnen werten
	var muell = null;          // Mülleimer unten, nur während des Ziehens sichtbar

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

	function startdaten(name) {
		var feld = document.getElementById('initial-state-' + 'heimstart' + '-' + name);
		if (!feld) { return null; }
		try { return JSON.parse(decodeURIComponent(escape(atob(feld.value)))); } catch (e) { return null; }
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

	// ---------- Schlüssel der Symbole ----------
	function istX(k) { return k.indexOf('x:') === 0; }
	function istGruppe(k) { return k.indexOf('g:') === 0; }
	function gruppeVon(k) { var id = k.slice(2); for (var i = 0; i < modell.gruppen.length; i++) { if (modell.gruppen[i].id === id) { return modell.gruppen[i]; } } return null; }
	function xGueltig(art) { var x = X_TYPEN[art]; return !!x && !!moeglich[x.braucht]; }
	function appGueltig(id) { return !!appsNachId[id] && id !== 'dashboard'; }
	function schluesselGueltig(k) {
		if (istX(k)) { return xGueltig(k.slice(2)); }
		if (istGruppe(k)) { return !!gruppeVon(k); }
		return appGueltig(k);
	}
	function name(k) {
		if (istX(k)) { return t(k.slice(2)); }
		if (istGruppe(k)) { return gruppeVon(k).name; }
		return appsNachId[k] ? appsNachId[k].name : k;
	}
	function grad(k) { return istX(k) ? X_TYPEN[k.slice(2)].farbe : farbe(k); }
	function glypheVon(k) {
		if (istX(k)) { return svgMaske(PFADE[k.slice(2)]); }
		var a = appsNachId[k];
		return a && a.icon ? 'url("' + a.icon + '")' : 'none';
	}

	// ---------- Modell aufbauen: gespeichert oder Standard ----------
	function modellBauen(apps) {
		var ids = apps.map(function (a) { return a.id; });
		var gespeichert = startdaten('layout');
		var m = { reihe: [], versteckt: [], gruppen: [] };
		modell = m;
		if (gespeichert && Array.isArray(gespeichert.reihe)) {
			(gespeichert.gruppen || []).forEach(function (g) {
				if (!g || !g.id) { return; }
				m.gruppen.push({ id: String(g.id), name: String(g.name || t('gruppe')), apps: (g.apps || []).filter(function (k) { return typeof k === 'string' && !istGruppe(k); }) });
			});
			m.gruppen.forEach(function (g) { g.apps = g.apps.filter(schluesselGueltig); });
			m.gruppen = m.gruppen.filter(function (g) { return g.apps.length > 0; });
			m.versteckt = (gespeichert.versteckt || []).filter(appGueltig);
			var imGebrauch = {};
			m.gruppen.forEach(function (g) { g.apps.forEach(function (k) { imGebrauch[k] = true; }); });
			gespeichert.reihe.forEach(function (k) {
				if (typeof k === 'string' && schluesselGueltig(k) && !imGebrauch[k] && m.versteckt.indexOf(k) < 0) { m.reihe.push(k); imGebrauch[k] = true; }
			});
			// Apps, die es beim Speichern noch nicht gab (später installiert): hinten anhängen
			ids.forEach(function (id) { if (!imGebrauch[id] && m.versteckt.indexOf(id) < 0) { m.reihe.push(id); } });
			return;
		}
		// Standard: Tabellen, Aktivität, Fotos und Musik ausgeblendet; „Office“ als Gruppe mit den Verknüpfungen für neue Dokumente
		m.versteckt = STANDARD_VERSTECKT.filter(appGueltig);
		m.reihe = ids.filter(function (id) { return m.versteckt.indexOf(id) < 0; });
		var arten = Object.keys(X_TYPEN).filter(xGueltig).map(function (a) { return 'x:' + a; });
		if (arten.length) {
			var mitglieder = (appGueltig('office') ? ['office'] : []).concat(arten);
			var stelle = m.reihe.indexOf('office');
			var gr = { id: 'office', name: t('office'), apps: mitglieder };
			m.gruppen.push(gr);
			if (stelle >= 0) { m.reihe[stelle] = 'g:office'; } else { m.reihe.splice(Math.min(1, m.reihe.length), 0, 'g:office'); }
		}
	}

	// ---------- Speichern: Reihenfolge der Apps (wie die Einstellungsseite) und die Einrichtung der Startseite ----------
	function anfrageKopf() {
		var token = (window.OC && OC.requestToken) || document.head.getAttribute('data-requesttoken') || '';
		return { 'OCS-APIRequest': 'true', 'requesttoken': token, 'Accept': 'application/json', 'Content-Type': 'application/json' };
	}
	function echteAppsInReihenfolge() {
		var ids = [];
		modell.reihe.forEach(function (k) {
			if (istGruppe(k)) { var g = gruppeVon(k); g.apps.forEach(function (m) { if (!istX(m)) { ids.push(m); } }); }
			else if (!istX(k)) { ids.push(k); }
		});
		return ids.concat(modell.versteckt);
	}
	function speichern() {
		var vorne = alleApps.filter(function (a) { return a.id === 'dashboard'; });
		var reihe = vorne.concat(echteAppsInReihenfolge().map(function (id) { return appsNachId[id]; }).filter(Boolean));
		var wert = {};
		reihe.forEach(function (a, i) { wert[a.id] = { order: i, app: a.app || a.id }; });
		var webroot = (window.OC && OC.webroot) || '';
		var kopf = anfrageKopf();
		var order = fetch(webroot + '/ocs/v2.php/apps/provisioning_api/api/v1/config/users/core/apporder', {
			method: 'POST', credentials: 'same-origin', headers: kopf, body: JSON.stringify({ configValue: JSON.stringify(wert) })
		}).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } });
		var layout = fetch(webroot + '/apps/heimstart/layout', {
			method: 'POST', credentials: 'same-origin', headers: kopf,
			body: JSON.stringify({ layout: JSON.stringify({ v: 1, reihe: modell.reihe, versteckt: modell.versteckt, gruppen: modell.gruppen }) })
		}).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } });
		return Promise.all([order, layout]).catch(function () {
			if (window.OCP && OCP.Toast) { OCP.Toast.error(t('fehler')); }
		});
	}
	function modellAusDom() {
		modell.reihe = Array.prototype.map.call(leiste.children, function (k) { return k.getAttribute('data-key'); }).filter(function (k) { return k && k !== 'plus'; });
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

	// ---------- Neues Dokument anlegen und öffnen ----------
	function stempel() {
		var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
		return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + '.' + z(d.getMinutes()) + '.' + z(d.getSeconds());
	}
	function neuAnlegen(art) {
		var x = X_TYPEN[art];
		var datei = t('neu_' + art) + ' ' + stempel() + '.' + x.endung;
		var webroot = (window.OC && OC.webroot) || '';
		if (x.endung !== 'whiteboard') {
			window.location.href = webroot + '/apps/eurooffice/new?name=' + encodeURIComponent(datei) + '&dir=' + encodeURIComponent('/');
			return;
		}
		var uid = (window.OC && OC.getCurrentUser && OC.getCurrentUser().uid) || '';
		fetch(webroot + '/remote.php/dav/files/' + encodeURIComponent(uid) + '/' + encodeURIComponent(datei), {
			method: 'PUT', credentials: 'same-origin',
			headers: { 'requesttoken': anfrageKopf().requesttoken, 'Content-Type': 'application/json' },
			body: '{"elements":[],"scrollToContent":true}'
		}).then(function (r) {
			var id = parseInt(r.headers.get('OC-FileId') || '', 10);
			if (!r.ok || !id) { throw new Error('HTTP ' + r.status); }
			window.location.href = webroot + '/apps/files/files/' + id + '?dir=%2F&openfile=true';
		}).catch(function () { if (window.OCP && OCP.Toast) { OCP.Toast.error(t('anlegen_fehler')); } });
	}

	// ---------- Ein Symbol (Knoten) ----------
	function symbolBauen(k) {
		var symbol = el('span', 'hs-symbol');
		if (istGruppe(k)) {
			symbol.classList.add('hs-gruppensymbol');
			gruppeVon(k).apps.slice(0, 4).forEach(function (m) {
				var mini = el('span', 'hs-mini');
				mini.style.setProperty('--hs-grad', grad(m));
				var gl = el('span', 'hs-mini-glyphe');
				gl.style.setProperty('--hs-icon', glypheVon(m));
				mini.appendChild(gl);
				symbol.appendChild(mini);
			});
			return symbol;
		}
		symbol.style.setProperty('--hs-grad', grad(k));
		var glyphe = el('span', 'hs-glyphe');
		glyphe.style.setProperty('--hs-icon', glypheVon(k));
		symbol.appendChild(glyphe);
		return symbol;
	}

	function knotenBauen(k, i, inKarte) {
		var link = el('a', 'hs-app');
		link.draggable = false;
		link.setAttribute('data-key', k);
		if (!istGruppe(k) && !istX(k)) { link.setAttribute('data-app', k); link.href = appsNachId[k].href; }
		else { link.href = '#'; link.setAttribute('role', 'button'); }
		if (istGruppe(k)) { link.classList.add('hs-gruppe'); link.setAttribute('data-gruppe', k.slice(2)); }
		link.style.setProperty('--i', String(i));
		link.appendChild(symbolBauen(k));
		link.appendChild(el('span', 'hs-name', name(k)));
		link.addEventListener('pointerdown', function (e) { ziehStart(e, link); });
		link.addEventListener('click', function (e) {
			if (geradeGezogen) { e.preventDefault(); return; }
			if (istX(k)) { e.preventDefault(); neuAnlegen(k.slice(2)); }
			else if (istGruppe(k)) { e.preventDefault(); gruppeOeffnen(gruppeVon(k)); }
		});
		link.addEventListener('keydown', function (e) { taste(e, link); });
		link.addEventListener('animationend', function () { link.style.animation = 'none'; });
		return link;
	}

	function plusBauen(i) {
		var link = el('a', 'hs-app hs-plus');
		link.href = '#';
		link.setAttribute('role', 'button');
		link.setAttribute('data-key', 'plus');
		link.setAttribute('aria-label', t('plus'));
		link.style.setProperty('--i', String(i));
		var symbol = el('span', 'hs-symbol');
		var glyphe = el('span', 'hs-glyphe');
		glyphe.style.setProperty('--hs-icon', svgMaske(PFADE.plus));
		symbol.appendChild(glyphe);
		link.appendChild(symbol);
		link.appendChild(el('span', 'hs-name', t('plus')));
		link.addEventListener('click', function (e) { e.preventDefault(); panelOeffnen(); });
		link.addEventListener('animationend', function () { link.style.animation = 'none'; });
		return link;
	}

	function leisteFuellen() {
		while (leiste.firstChild) { leiste.removeChild(leiste.firstChild); }
		modell.reihe.forEach(function (k, i) { leiste.appendChild(knotenBauen(k, i)); });
		leiste.appendChild(plusBauen(modell.reihe.length));
	}

	// ---------- Ziehen mit Maus und Finger ----------
	function ziehStart(e, link) {
		if (e.button !== undefined && e.button !== 0) { return; }
		if (zieh) { return; }
		zieh = {
			link: link, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
			aktiv: false, timer: null, maus: e.pointerType === 'mouse', geist: null, reihe: null,
			schluessel: link.getAttribute('data-key'), karte: link.closest('.hs-karte'), gruppeZiel: null, gruppeTimer: null, muell: false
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
		zieh.reihe = modell.reihe.join(',');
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

		if (!zieh.karte) { link.classList.add('hs-platz'); }
		document.body.classList.add('hs-ziehen');
		// Mülleimer: erscheint beim Ziehen eines Symbols (Gruppen lösen sich auf, indem man alle Symbole herauszieht)
		if (!istGruppe(zieh.schluessel)) { muellZeigen(true); }
		if (!zieh.maus && navigator.vibrate) { navigator.vibrate(8); }
		folgen();
	}

	function muellZeigen(an) {
		if (!muell) {
			muell = el('div', 'hs-muell');
			var sym = el('span', 'hs-muell-symbol');
			sym.style.setProperty('--hs-icon', svgMaske(PFADE.muell));
			muell.appendChild(sym);
			muell.appendChild(el('span', 'hs-muell-text', t('muell')));
			document.body.appendChild(muell);
		}
		muell.classList.toggle('hs-muell-da', an);
		if (!an) { muell.classList.remove('hs-muell-an'); }
	}

	// Platz eines Symbols ohne die laufende Animation (FLIP verschiebt es per transform zum Endplatz)
	function endplatz(k) {
		var r = k.getBoundingClientRect();
		var m = getComputedStyle(k).transform;
		if (!m || m === 'none' || !window.DOMMatrixReadOnly) { return r; }
		var d = new DOMMatrixReadOnly(m);
		return { left: r.left - d.m41, top: r.top - d.m42, width: r.width, height: r.height };
	}

	function gruppeZielLoesen() {
		if (zieh.gruppeTimer) { clearTimeout(zieh.gruppeTimer); zieh.gruppeTimer = null; }
		if (zieh.gruppeZiel) { zieh.gruppeZiel.classList.remove('hs-gruppieren'); zieh.gruppeZiel = null; }
	}

	function folgen() {
		zieh.geist.style.transform = 'translate(' + (zieh.x - zieh.x0) + 'px,' + (zieh.y - zieh.y0) + 'px)';
		// Mülleimer: Zeiger darüber (mit etwas Spielraum)
		if (muell && muell.classList.contains('hs-muell-da')) {
			var mr = muell.getBoundingClientRect();
			var ueber = zieh.x > mr.left - 24 && zieh.x < mr.right + 24 && zieh.y > mr.top - 24 && zieh.y < mr.bottom + 24;
			if (ueber !== zieh.muell) { zieh.muell = ueber; muell.classList.toggle('hs-muell-an', ueber); zieh.geist.classList.toggle('hs-geist-weg', ueber); }
			if (ueber) { gruppeZielLoesen(); return; }
		}
		if (zieh.karte) { return; }   // aus einer Gruppe heraus: nur Mülleimer oder Herausziehen, kein Umordnen
		// Ziel nach den Endplätzen suchen, nicht mit elementFromPoint: Sonst gleitet ein gerade verschobenes Symbol
		// während seiner Animation wieder unter den Zeiger und wird zurückgetauscht (Zappeln, Matthias 10.12.2026).
		// Nur der innere Bereich zählt (20 % Rand), damit an der Grenze zweier Symbole nichts hin und her springt.
		var kinder = Array.prototype.slice.call(leiste.children);
		var ziel = null;
		for (var i = 0; i < kinder.length && !ziel; i++) {
			if (kinder[i] === zieh.link || kinder[i].classList.contains('hs-plus')) { continue; }
			var r = endplatz(kinder[i]), rx = r.width * 0.2, ry = r.height * 0.2;
			if (zieh.x > r.left + rx && zieh.x < r.left + r.width - rx && zieh.y > r.top + ry && zieh.y < r.top + r.height - ry) {
				ziel = kinder[i];
			}
		}
		if (!ziel) { gruppeZielLoesen(); return; }
		// Mitte eines anderen Symbols (Gruppen werden nicht verschachtelt): kurz halten macht eine Gruppe daraus
		var rz = endplatz(ziel);
		var inMitte = !istGruppe(zieh.schluessel) && Math.abs(zieh.x - (rz.left + rz.width / 2)) < rz.width * 0.2 && Math.abs(zieh.y - (rz.top + rz.height / 2)) < rz.height * 0.2;
		if (inMitte) {
			if (zieh.gruppeZiel !== ziel && !zieh.gruppeTimer) {
				zieh.gruppeTimer = setTimeout(function () {
					zieh.gruppeTimer = null;
					if (zieh) { zieh.gruppeZiel = ziel; ziel.classList.add('hs-gruppieren'); if (!zieh.maus && navigator.vibrate) { navigator.vibrate(8); } }
				}, 450);
			}
			return;
		}
		gruppeZielLoesen();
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

	function geistWeg(z, schrumpfen) {
		z.geist.classList.remove('ist-gehoben');
		z.geist.classList.add(schrumpfen ? 'ist-weg' : 'ist-landet');
		setTimeout(function () {
			z.geist.remove();
			z.link.classList.remove('hs-platz');
			document.body.classList.remove('hs-ziehen');
			muellZeigen(false);
		}, 260);
	}

	function ziehEnde() {
		if (!zieh) { return; }
		aufraeumen();
		var z = zieh;
		zieh = null;
		if (z.gruppeTimer) { clearTimeout(z.gruppeTimer); }
		if (!z.aktiv) { return; }
		geradeGezogen = true;
		setTimeout(function () { geradeGezogen = false; }, 50);

		// 1. in den Mülleimer: ausblenden
		if (z.muell) { geistWeg(z, true); ausblenden(z.schluessel); return; }
		// 2. aus einer Gruppe herausgezogen (Zeiger außerhalb des Fensters der Gruppe)
		if (z.karte) {
			var kr = z.karte.getBoundingClientRect();
			var drin = z.x >= kr.left && z.x <= kr.right && z.y >= kr.top && z.y <= kr.bottom;
			geistWeg(z, !drin ? false : false);
			if (!drin) { ausGruppeLoesen(z.karte.getAttribute('data-gruppe'), z.schluessel); }
			return;
		}
		// 3. auf die Mitte eines anderen Symbols: Gruppe bilden bzw. dazu
		if (z.gruppeZiel) {
			var zielKey = z.gruppeZiel.getAttribute('data-key');
			z.gruppeZiel.classList.remove('hs-gruppieren');
			geistWeg(z, true);
			gruppieren(z.schluessel, zielKey);
			return;
		}
		// 4. neuer Platz in der Reihe: Geist gleitet dorthin
		var r = z.link.getBoundingClientRect();
		var basisLinks = parseFloat(z.geist.style.left), basisOben = parseFloat(z.geist.style.top);
		z.geist.classList.remove('ist-gehoben');
		z.geist.classList.add('ist-landet');
		z.geist.style.transform = 'translate(' + (r.left - basisLinks) + 'px,' + (r.top - basisOben) + 'px)';
		setTimeout(function () {
			z.geist.remove();
			z.link.classList.remove('hs-platz');
			document.body.classList.remove('hs-ziehen');
			muellZeigen(false);
		}, 260);

		modellAusDom();
		if (modell.reihe.join(',') !== z.reihe) { speichern(); }
	}

	function ziehAbbruch() {
		if (!zieh) { return; }
		var z = zieh;
		if (z.aktiv) { ziehEnde(); return; }
		aufraeumen();
		zieh = null;
	}

	// ---------- Ausblenden, Hinzufügen, Gruppen ----------
	function ausblenden(k) {
		modell.reihe = modell.reihe.filter(function (x) { return x !== k; });
		modell.gruppen.forEach(function (g) { g.apps = g.apps.filter(function (x) { return x !== k; }); });
		if (!istX(k) && !istGruppe(k) && modell.versteckt.indexOf(k) < 0) { modell.versteckt.push(k); }
		gruppenAufraeumen();
		schliesseAnsicht();
		leisteFuellen();
		speichern();
	}

	// Gruppen mit weniger als zwei Symbolen löst die Startseite auf (ein Symbol rückt an den Platz der Gruppe)
	function gruppenAufraeumen() {
		modell.gruppen.slice().forEach(function (g) {
			if (g.apps.length > 1) { return; }
			var stelle = modell.reihe.indexOf('g:' + g.id);
			if (stelle >= 0) { if (g.apps.length) { modell.reihe[stelle] = g.apps[0]; } else { modell.reihe.splice(stelle, 1); } }
			modell.gruppen = modell.gruppen.filter(function (x) { return x !== g; });
		});
	}

	function gruppieren(a, b) {
		var g = istGruppe(b) ? gruppeVon(b) : null;
		modell.reihe = modell.reihe.filter(function (x) { return x !== a; });
		if (g) {
			g.apps.push(a);
		} else {
			g = { id: 'g' + Date.now().toString(36), name: t('gruppe'), apps: [b, a] };
			modell.gruppen.push(g);
			modell.reihe[modell.reihe.indexOf(b)] = 'g:' + g.id;
		}
		leisteFuellen();
		speichern();
	}

	function ausGruppeLoesen(gruppenId, k) {
		var g = gruppeVon('g:' + gruppenId);
		if (!g) { return; }
		g.apps = g.apps.filter(function (x) { return x !== k; });
		var stelle = modell.reihe.indexOf('g:' + g.id);
		modell.reihe.splice(stelle + 1, 0, k);
		gruppenAufraeumen();
		schliesseAnsicht();
		leisteFuellen();
		speichern();
	}

	function verfuegbar() {
		var da = {};
		modell.reihe.forEach(function (k) { da[k] = true; });
		modell.gruppen.forEach(function (g) { g.apps.forEach(function (k) { da[k] = true; }); });
		var liste = modell.versteckt.filter(appGueltig);
		Object.keys(X_TYPEN).forEach(function (a) { if (xGueltig(a) && !da['x:' + a]) { liste.push('x:' + a); } });
		return liste;
	}

	function hinzufuegen(k) {
		if (istX(k)) { modell.reihe.push(k); }
		else { modell.versteckt = modell.versteckt.filter(function (x) { return x !== k; }); modell.reihe.push(k); }
		leisteFuellen();
		speichern();
	}

	// ---------- Fenster: Gruppe öffnen, Symbole hinzufügen ----------
	var ansicht = null;
	function schliesseAnsicht() {
		if (ansicht) { ansicht.remove(); ansicht = null; }
		document.removeEventListener('keydown', ansichtTaste);
	}
	function ansichtTaste(e) { if (e.key === 'Escape') { schliesseAnsicht(); } }
	function ansichtOeffnen(karteKlasse) {
		schliesseAnsicht();
		ansicht = el('div', 'hs-ansicht');
		var karte = el('div', 'hs-karte ' + (karteKlasse || ''));
		ansicht.appendChild(karte);
		ansicht.addEventListener('pointerdown', function (e) { if (e.target === ansicht) { schliesseAnsicht(); } });
		document.body.appendChild(ansicht);
		document.addEventListener('keydown', ansichtTaste);
		void ansicht.offsetWidth;
		ansicht.classList.add('hs-ansicht-da');
		return karte;
	}

	function gruppeOeffnen(g) {
		var karte = ansichtOeffnen('hs-gruppenkarte');
		karte.setAttribute('data-gruppe', g.id);
		var feld = el('input', 'hs-karte-name');
		feld.type = 'text';
		feld.value = g.name;
		feld.maxLength = 30;
		feld.setAttribute('aria-label', t('gruppenname'));
		function uebernehmen() {
			var neu = feld.value.trim() || t('gruppe');
			if (neu === g.name) { return; }
			g.name = neu;
			var kn = leiste.querySelector('[data-gruppe="' + g.id + '"] .hs-name');
			if (kn) { kn.textContent = neu; }
			speichern();
		}
		feld.addEventListener('change', uebernehmen);
		feld.addEventListener('keydown', function (e) { if (e.key === 'Enter') { feld.blur(); } });
		karte.appendChild(feld);
		var raster = el('div', 'hs-karte-apps');
		g.apps.forEach(function (k, i) { raster.appendChild(knotenBauen(k, i)); });
		karte.appendChild(raster);
	}

	function panelOeffnen() {
		var karte = ansichtOeffnen('hs-panel');
		karte.appendChild(el('div', 'hs-karte-titel', t('panel')));
		var liste = verfuegbar();
		if (!liste.length) { karte.appendChild(el('p', 'hs-karte-leer', t('leer'))); return; }
		var raster = el('div', 'hs-karte-apps');
		liste.forEach(function (k, i) {
			var link = el('a', 'hs-app hs-wahl');
			link.href = '#';
			link.setAttribute('role', 'button');
			link.setAttribute('data-key', k);
			link.style.setProperty('--i', String(i));
			link.appendChild(symbolBauen(k));
			link.appendChild(el('span', 'hs-name', name(k)));
			link.addEventListener('click', function (e) {
				e.preventDefault();
				hinzufuegen(k);
				link.remove();
				if (!raster.children.length) { schliesseAnsicht(); }
			});
			raster.appendChild(link);
		});
		karte.appendChild(raster);
	}

	// Tastatur: Alt + Pfeil links/rechts verschiebt die App mit dem Fokus
	function taste(e, link) {
		if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) { return; }
		if (link.closest('.hs-karte')) { return; }
		e.preventDefault();
		var nachbar = e.key === 'ArrowLeft' ? link.previousElementSibling : link.nextElementSibling;
		if (!nachbar || nachbar.classList.contains('hs-plus')) { return; }
		nachruecken(function () {
			leiste.insertBefore(link, e.key === 'ArrowLeft' ? nachbar : nachbar.nextSibling);
		});
		link.focus();
		modellAusDom();
		speichern();
	}

	// ---------- Aufbau ----------
	function baue() {
		alleApps = appsLesen();
		appsNachId = {};
		alleApps.forEach(function (a) { appsNachId[a.id] = a; });
		var apps = alleApps.filter(function (a) { return a.id !== 'dashboard'; });
		if (!apps.length) { return false; }
		var faehig = startdaten('moeglichkeiten');
		if (faehig) { moeglich = { eurooffice: !!faehig.eurooffice, whiteboard: !!faehig.whiteboard }; }
		modellBauen(apps);

		buehne = el('div', 'hs-buehne');
		buehne.id = 'hs-buehne';
		buehne.appendChild(el('div', 'hs-ki-platz'));

		leiste = el('nav', 'hs-apps');
		leiste.setAttribute('aria-label', t('leiste'));
		leisteFuellen();
		// Lang drücken öffnet sonst das Kontextmenü (Handy) bzw. zieht den Link heraus
		leiste.addEventListener('contextmenu', function (e) { if (zieh || e.pointerType !== 'mouse') { e.preventDefault(); } });
		leiste.addEventListener('dragstart', function (e) { e.preventDefault(); });
		// Während des Ziehens mit dem Finger nicht die Seite rollen
		leiste.addEventListener('touchmove', function (e) { if (zieh && zieh.aktiv) { e.preventDefault(); } }, { passive: false });

		buehne.appendChild(leiste);
		// AGPL: Wer die Seite im Netz nutzt, bekommt den Quelltext dieser App (Link klein, ganz unten am Fensterrand)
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
	// Seit 11.12.2026 läuft davor das Logo-Intro (apps.css, img/intro.svg): Die Startseite erscheint frühestens nach
	// seinem Ende. Gemessen an der Animation hs-punkte-ein (body::after), die mit dem ersten Bild startet; das SVG-Bild
	// startet etwas später (bis rund 0,5 s), darum 2,6 s statt 2,2 s.
	var INTRO_MS = 2600;
	function introRest() {
		try {
			var a = document.getAnimations().filter(function (x) { return x.animationName === 'hs-punkte-ein'; })[0];
			if (a && a.currentTime !== null) { return Math.max(0, INTRO_MS - a.currentTime); }
		} catch (e) { /* ältere Browser: nach der Zeit seit dem Laden */ }
		return Math.max(0, INTRO_MS - performance.now());
	}
	function bereit() {
		setTimeout(function () { document.body.classList.add('hs-bereit'); }, introRest());
	}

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
