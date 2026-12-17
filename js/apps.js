/*
 * Startseite (Dashboard) im Stil von somethingwithai.net: Begrüßung, darunter der Assistent, darunter
 * die Apps (Kalender, Talk, Dateien …) als bunte Symbole, die sich wie auf dem iPhone verhalten.
 *
 * Die Apps kommen aus der Navigation von Nextcloud (Initial State "core/apps"), in der
 * Reihenfolge des Nutzers. Die neue Reihenfolge speichert das Skript dort, wo Nextcloud sie selbst ablegt
 * (Nutzer-Einstellung core/apporder, wie unter Einstellungen → Design → Navigationsleiste). Sie gilt damit auch für
 * das App-Menü oben und auf allen Geräten. Das Dashboard bleibt darin immer vorne, denn die erste App dieser
 * Liste öffnet Nextcloud nach der Anmeldung.
 *
 * So wie auf dem iPhone (Wunsch von Matthias, 17.12.2026):
 *  - Antippen öffnet die App mit Zoom aus dem Symbol (appStarten), Drücken dunkelt das Symbol ab und drückt es ein.
 *  - Gedrückt halten (Finger) oder rechte Maustaste öffnet ein Menü (Startseite bearbeiten, Entfernen). Ein Symbol ziehen
 *    schaltet den Bearbeitungsmodus ein: alle Symbole wackeln, ein „−“ sitzt an der Ecke, oben stehen „+“ und „Fertig“.
 *    Beenden mit „Fertig“, Esc oder Tippen auf freie Fläche.
 *  - Beim Ziehen gleiten die anderen Symbole mit einer Federbewegung zur Seite. Ein Symbol auf die Mitte eines anderen
 *    halten macht eine Gruppe (Ordner mit 3 × 3 Mini-Symbolen, das Ziel bläht sich auf); ein Klick öffnet sie mit Flug der
 *    Symbole aus dem Ordner, ein Symbol aus dem Fenster gezogen verlässt die Gruppe.
 *  - Das „+“ hinter den Symbolen holt Ausgeblendetes zurück, bietet Verknüpfungen für neue Dokumente an (Euro-Office, Whiteboard)
 *    und, wenn der Administrator Apps freigegeben hat, neue Apps aus dem Nextcloud-App-Store zum Laden („Neue Apps“,
 *    StoreController.php). Das alles speichert POST /apps/heimstart/layout je Konto (LayoutController.php).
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
			anlegen_fehler: 'Das Dokument ließ sich nicht anlegen.', gruppenname: 'Name der Gruppe', neu_titel: 'Neu anlegen', apps_titel: 'Apps',
			fertig: 'Fertig', bearbeiten: 'Startseite bearbeiten', entfernen: 'Entfernen', minus: 'Von der Startseite entfernen', aufloesen: 'Gruppe auflösen',
			umbenennen: 'Gruppe umbenennen', tab_symbole: 'Symbole', tab_apps: 'Neue Apps', laden: 'Laden', lade_apps: 'Wird geladen …',
			apps_leer: 'Der Administrator hat keine weiteren Apps freigegeben.', apps_fehler: 'Die Liste der Apps ließ sich nicht laden.', freigeben: 'Apps freigeben …',
			install_fehler: 'Die App „{n}“ ließ sich nicht installieren.', install_nicht_frei: 'Diese App hat der Administrator nicht freigegeben.',
			install_gesperrt: 'Die App wird gerade von jemand anderem installiert.', install_fertig_ohne: 'Die App „{n}“ ist installiert.',
			install_store_aus: 'Apps zu installieren ist auf diesem Server abgeschaltet.', install_zuviel: 'Zu viele Versuche. Bitte in einigen Minuten noch einmal.' },
		en: { fehler: 'The order of the apps could not be saved.', leiste: 'Apps (move: drag, or Alt + arrow key)', quelle: 'Source code of this start page (AGPL)',
			plus: 'Add', muell: 'Drag here to hide', panel: 'Add icons', leer: 'Everything is already here.', gruppe: 'Group', office: 'Office',
			text: 'Text', tabelle: 'Spreadsheet', praesentation: 'Presentation', whiteboard: 'Whiteboard', zu: 'Close',
			neu_text: 'New document', neu_tabelle: 'New spreadsheet', neu_praesentation: 'New presentation', neu_whiteboard: 'New whiteboard',
			anlegen_fehler: 'The document could not be created.', gruppenname: 'Group name', neu_titel: 'Create new', apps_titel: 'Apps',
			fertig: 'Done', bearbeiten: 'Edit start page', entfernen: 'Remove', minus: 'Remove from start page', aufloesen: 'Ungroup',
			umbenennen: 'Rename group', tab_symbole: 'Icons', tab_apps: 'New apps', laden: 'Get', lade_apps: 'Loading …',
			apps_leer: 'The administrator has not approved any more apps.', apps_fehler: 'The list of apps could not be loaded.', freigeben: 'Approve apps …',
			install_fehler: 'The app “{n}” could not be installed.', install_nicht_frei: 'The administrator has not approved this app.',
			install_gesperrt: 'Someone else is installing this app right now.', install_fertig_ohne: 'The app “{n}” is installed.',
			install_store_aus: 'Installing apps is turned off on this server.', install_zuviel: 'Too many attempts. Please try again in a few minutes.' },
		es: { fehler: 'No se pudo guardar el orden de las aplicaciones.', leiste: 'Aplicaciones (mover: arrastrar, o Alt + flecha)', quelle: 'Código fuente de esta página de inicio (AGPL)',
			plus: 'Añadir', muell: 'Arrastra aquí para ocultar', panel: 'Añadir iconos', leer: 'Ya está todo aquí.', gruppe: 'Grupo', office: 'Office',
			text: 'Texto', tabelle: 'Hoja de cálculo', praesentation: 'Presentación', whiteboard: 'Pizarra', zu: 'Cerrar',
			neu_text: 'Documento nuevo', neu_tabelle: 'Hoja de cálculo nueva', neu_praesentation: 'Presentación nueva', neu_whiteboard: 'Pizarra nueva',
			anlegen_fehler: 'No se pudo crear el documento.', gruppenname: 'Nombre del grupo', neu_titel: 'Crear nuevo', apps_titel: 'Aplicaciones',
			fertig: 'Listo', bearbeiten: 'Editar página de inicio', entfernen: 'Quitar', minus: 'Quitar de la página de inicio', aufloesen: 'Deshacer grupo',
			umbenennen: 'Renombrar grupo', tab_symbole: 'Iconos', tab_apps: 'Nuevas apps', laden: 'Obtener', lade_apps: 'Cargando …',
			apps_leer: 'El administrador no ha autorizado más aplicaciones.', apps_fehler: 'No se pudo cargar la lista de aplicaciones.', freigeben: 'Autorizar aplicaciones …',
			install_fehler: 'No se pudo instalar la aplicación «{n}».', install_nicht_frei: 'El administrador no ha autorizado esta aplicación.',
			install_gesperrt: 'Otra persona está instalando esta aplicación ahora mismo.', install_fertig_ohne: 'La aplicación «{n}» está instalada.',
			install_store_aus: 'La instalación de aplicaciones está desactivada en este servidor.', install_zuviel: 'Demasiados intentos. Inténtalo de nuevo en unos minutos.' },
		fr: { fehler: "L'ordre des applications n'a pas pu être enregistré.", leiste: 'Applications (déplacer : glisser, ou Alt + flèche)', quelle: "Code source de cette page d'accueil (AGPL)",
			plus: 'Ajouter', muell: 'Glisser ici pour masquer', panel: 'Ajouter des icônes', leer: 'Tout est déjà là.', gruppe: 'Groupe', office: 'Office',
			text: 'Texte', tabelle: 'Tableur', praesentation: 'Présentation', whiteboard: 'Tableau blanc', zu: 'Fermer',
			neu_text: 'Nouveau document', neu_tabelle: 'Nouveau tableur', neu_praesentation: 'Nouvelle présentation', neu_whiteboard: 'Nouveau tableau blanc',
			anlegen_fehler: "Le document n'a pas pu être créé.", gruppenname: 'Nom du groupe', neu_titel: 'Créer', apps_titel: 'Applications',
			fertig: 'OK', bearbeiten: "Modifier la page d'accueil", entfernen: 'Supprimer', minus: "Retirer de la page d'accueil", aufloesen: 'Dissocier le groupe',
			umbenennen: 'Renommer le groupe', tab_symbole: 'Icônes', tab_apps: 'Nouvelles apps', laden: 'Obtenir', lade_apps: 'Chargement …',
			apps_leer: "L'administrateur n'a pas autorisé d'autres applications.", apps_fehler: "La liste des applications n'a pas pu être chargée.", freigeben: 'Autoriser des applications …',
			install_fehler: "L'application « {n} » n'a pas pu être installée.", install_nicht_frei: "L'administrateur n'a pas autorisé cette application.",
			install_gesperrt: "Quelqu'un d'autre installe cette application en ce moment.", install_fertig_ohne: "L'application « {n} » est installée.",
			install_store_aus: "L'installation d'applications est désactivée sur ce serveur.", install_zuviel: 'Trop de tentatives. Réessaie dans quelques minutes.' }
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
		minus: 'M5 11h14v2H5z',
		muell: 'M9 3h6l1 1h4v2H4V4h4l1-1zM6 8h12l-1 12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8zm4 2v9h1.6v-9H10zm3.4 0v9H15v-9h-1.6z',
		raster: 'M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z',
		stift: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
		entfernen: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM7 11h10v2H7v-2z',
		aufloesen: 'M3 5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v2H3V5zm0 6h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8z'
	};
	// Verknüpfungen: neues Dokument anlegen und öffnen (Euro-Office legt .docx/.xlsx/.pptx an, das Whiteboard eine .whiteboard-Datei)
	var X_TYPEN = {
		text:          { endung: 'docx', farbe: 'linear-gradient(160deg,#5aa0ff,#1f5fd6)', braucht: 'eurooffice' },
		tabelle:       { endung: 'xlsx', farbe: 'linear-gradient(160deg,#4cd68a,#17924f)', braucht: 'eurooffice' },
		praesentation: { endung: 'pptx', farbe: 'linear-gradient(160deg,#ffa24d,#e5571f)', braucht: 'eurooffice' },
		whiteboard:    { endung: 'whiteboard', farbe: 'linear-gradient(160deg,#ff8fb1,#e03d73)', braucht: 'whiteboard' }
	};

	var leiste = null, buehne = null, plusKnoten = null;
	var alleApps = [];         // alle Navigations-Einträge (für das Speichern, inkl. Dashboard)
	var appsNachId = {};
	var moeglich = { eurooffice: false, whiteboard: false };
	// Was das Konto eingerichtet hat: Reihenfolge der Symbole (App-Kennung, „x:<Art>“ für Verknüpfungen, „g:<Nr>“ für Gruppen),
	// ausgeblendete Apps und die Gruppen mit ihren Mitgliedern
	var modell = { reihe: [], versteckt: [], gruppen: [] };
	var store = { ids: [], admin: false, verwaltung: '' };   // freigegebene, noch nicht installierte Apps (Startdaten heimstart/store)
	var installierend = {};    // App-Kennung → { name }: Symbole, die gerade geladen werden („i:<Kennung>“, nicht gespeichert)
	var bearbeiten = false;    // Bearbeitungsmodus (alles wackelt)
	var zieh = null;           // laufendes Verschieben
	var geradeGezogen = false; // Klick nach dem Ziehen nicht als Öffnen werten
	var muell = null;          // Mülleimer unten, nur während des Ziehens sichtbar
	var werkzeug = null;       // „+“ und „Fertig“ oben, nur im Bearbeitungsmodus
	var offeneGruppe = null;   // Kennung der Gruppe, deren Fenster offen ist
	var kleinBewegung = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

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

	// ---------- Bewegung: Federkurven und Animation ----------
	// Echte Feder (gedämpfte Schwingung) als CSS-Kurve linear(…); auf alten Browsern eine weiche Kurve. zeta < 1 schwingt
	// leicht über (so federn die Symbole auf dem iPhone), sekunden = Dauer bis zur Ruhe.
	var FEDERN = {};
	var LINEAR_OK = !!(window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)'));
	function feder(zeta, sekunden) {
		if (!LINEAR_OK) { return 'cubic-bezier(0.22, 1, 0.36, 1)'; }
		var schluessel = zeta + '/' + sekunden;
		if (FEDERN[schluessel]) { return FEDERN[schluessel]; }
		var w0 = 4 / (zeta * sekunden), wd = w0 * Math.sqrt(1 - zeta * zeta), punkte = [], n = 40;
		for (var i = 0; i <= n; i++) {
			var s = sekunden * i / n;
			var x = 1 - Math.exp(-zeta * w0 * s) * (Math.cos(wd * s) + (zeta * w0 / wd) * Math.sin(wd * s));
			punkte.push(i === 0 ? 0 : (i === n ? 1 : Math.round(x * 1000) / 1000));
		}
		FEDERN[schluessel] = 'linear(' + punkte.join(', ') + ')';
		return FEDERN[schluessel];
	}
	var WEICH = 'cubic-bezier(0.32, 0.72, 0, 1)';   // ohne Überschwingen, für Zumachen und Wegfliegen

	function bewege(knoten, bilder, opt) {
		opt = opt || {};
		if (!knoten || !knoten.animate) { return { finished: Promise.resolve(), cancel: function () {} }; }
		var a = knoten.animate(bilder, {
			duration: kleinBewegung ? 1 : (opt.dauer || 400), easing: opt.kurve || WEICH, fill: opt.fill || 'none',
			delay: kleinBewegung ? 0 : (opt.verzoegerung || 0), direction: opt.richtung || 'normal'
		});
		return a;
	}

	// ---------- Schlüssel der Symbole ----------
	function istX(k) { return k.indexOf('x:') === 0; }
	function istGruppe(k) { return k.indexOf('g:') === 0; }
	function istInstall(k) { return k.indexOf('i:') === 0; }
	function gruppeVon(k) { var id = k.slice(2); for (var i = 0; i < modell.gruppen.length; i++) { if (modell.gruppen[i].id === id) { return modell.gruppen[i]; } } return null; }
	function xGueltig(art) { var x = X_TYPEN[art]; return !!x && !!moeglich[x.braucht]; }
	function appGueltig(id) { return !!appsNachId[id] && id !== 'dashboard'; }
	function schluesselGueltig(k) {
		if (istX(k)) { return xGueltig(k.slice(2)); }
		if (istGruppe(k)) { return !!gruppeVon(k); }
		if (istInstall(k)) { return false; }
		return appGueltig(k);
	}
	function name(k) {
		if (istX(k)) { return t(k.slice(2)); }
		if (istGruppe(k)) { return gruppeVon(k).name; }
		if (istInstall(k)) { return installierend[k.slice(2)] ? installierend[k.slice(2)].name : k.slice(2); }
		return appsNachId[k] ? appsNachId[k].name : k;
	}
	function grad(k) {
		if (istX(k)) { return X_TYPEN[k.slice(2)].farbe; }
		if (istInstall(k)) { return farbe(k.slice(2)); }
		return farbe(k);
	}
	function glypheVon(k) {
		if (istX(k)) { return svgMaske(PFADE[k.slice(2)]); }
		var a = appsNachId[k];
		return a && a.icon ? 'url("' + a.icon + '")' : 'none';
	}
	function buchstabe(text) {
		var m = String(text || '?').match(/[A-Za-z0-9À-ɏ]/);
		return (m ? m[0] : '?').toUpperCase();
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
	function webwurzel() { return (window.OC && OC.webroot) || ''; }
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
		var kopf = anfrageKopf();
		var order = fetch(webwurzel() + '/ocs/v2.php/apps/provisioning_api/api/v1/config/users/core/apporder', {
			method: 'POST', credentials: 'same-origin', headers: kopf, body: JSON.stringify({ configValue: JSON.stringify(wert) })
		}).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } });
		var layout = fetch(webwurzel() + '/apps/heimstart/layout', {
			method: 'POST', credentials: 'same-origin', headers: kopf,
			body: JSON.stringify({ layout: JSON.stringify({ v: 1, reihe: modell.reihe, versteckt: modell.versteckt, gruppen: modell.gruppen }) })
		}).then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } });
		return Promise.all([order, layout]).catch(function () { meldung(t('fehler')); });
	}
	function modellAusDom() {
		modell.reihe = Array.prototype.map.call(leiste.children, function (k) { return k.getAttribute('data-key'); })
			.filter(function (k) { return k && k !== 'plus' && !istInstall(k); });
	}

	// Kurze Meldung oben (statt der Toasts der Nextcloud, die es nicht in jeder Version gibt)
	function meldung(text) {
		var m = el('div', 'hs-meldung', text);
		m.setAttribute('role', 'status');
		document.body.appendChild(m);
		void m.offsetWidth;
		m.classList.add('hs-meldung-da');
		setTimeout(function () { m.classList.remove('hs-meldung-da'); setTimeout(function () { m.remove(); }, 500); }, 4800);
	}

	// ---------- Weiches Nachrücken der anderen Symbole (FLIP mit Feder) ----------
	// Verschiebung, die gerade durch eine laufende Bewegung auf dem Knoten liegt (ohne sie ist die Rechnung am Ziel falsch)
	function versatz(k) {
		var m = getComputedStyle(k).transform;
		if (!m || m === 'none' || !window.DOMMatrixReadOnly) { return { x: 0, y: 0 }; }
		var d = new DOMMatrixReadOnly(m);
		return { x: d.m41, y: d.m42 };
	}
	function nachruecken(behaelter, aendern) {
		var kinder = Array.prototype.slice.call(behaelter.children);
		var vorher = kinder.map(function (k) { return k.getBoundingClientRect(); });
		aendern();
		kinder.forEach(function (k, i) {
			if (!k.isConnected) { return; }
			var n = k.getBoundingClientRect(), v = versatz(k);
			var dx = vorher[i].left - (n.left - v.x), dy = vorher[i].top - (n.top - v.y);
			if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { return; }
			if (k.hsFlip) { k.hsFlip.cancel(); }
			k.hsFlip = bewege(k, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { dauer: 440, kurve: feder(0.8, 0.44) });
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
		var webroot = webwurzel();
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
		}).catch(function () { meldung(t('anlegen_fehler')); });
	}

	// ---------- App öffnen: das Symbol wächst zum ganzen Bild (wie das Öffnen einer App auf dem iPhone) ----------
	var startAnimation = null;
	function appStarten(e, link) {
		if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || link.target === '_blank') { return; }
		if (kleinBewegung || !link.animate || document.querySelector('.hs-start')) { return; }
		var k = link.getAttribute('data-key');
		e.preventDefault();
		var r = link.querySelector('.hs-symbol').getBoundingClientRect();
		var radius = parseFloat(getComputedStyle(link.querySelector('.hs-symbol')).borderTopLeftRadius) || 16;
		var decke = el('div', 'hs-start');
		decke.style.background = grad(k);
		var glyphe = el('span', 'hs-start-glyphe');
		glyphe.style.setProperty('--hs-icon', glypheVon(k));
		decke.appendChild(glyphe);
		document.body.appendChild(decke);
		var vb = window.innerWidth, vh = window.innerHeight;
		var dauer = 460;
		bewege(decke, [
			{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: radius + 'px' },
			{ left: '0px', top: '0px', width: vb + 'px', height: vh + 'px', borderRadius: '0px' }
		], { dauer: dauer, kurve: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
		bewege(glyphe, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.8)' }], { dauer: dauer * 0.8, kurve: 'ease-in', fill: 'forwards' });
		// Die Startseite rückt etwas heran und blendet aus
		var mx = r.left + r.width / 2, my = r.top + r.height / 2, br = buehne.getBoundingClientRect();
		buehne.style.transformOrigin = (mx - br.left) + 'px ' + (my - br.top) + 'px';
		startAnimation = bewege(buehne, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.18)', opacity: 0 }], { dauer: dauer * 0.85, kurve: 'ease-in', fill: 'forwards' });
		setTimeout(function () { window.location.href = link.href; }, dauer - 40);
		// Dauert das Laden oder ist es ein Download, soll die Fläche nicht stehen bleiben
		setTimeout(startAufraeumen, 9000);
	}
	function startAufraeumen() {
		var d = document.querySelector('.hs-start');
		if (d) { d.remove(); }
		if (startAnimation) { startAnimation.cancel(); startAnimation = null; }
	}

	// ---------- Ein Symbol (Knoten) ----------
	function minusBauen() {
		var b = el('span', 'hs-minus');
		b.setAttribute('role', 'button');
		b.setAttribute('aria-label', t('minus'));
		var g = el('span', 'hs-minus-glyphe');
		g.style.setProperty('--hs-icon', svgMaske(PFADE.minus));
		b.appendChild(g);
		b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
		b.addEventListener('click', function (e) {
			e.preventDefault();
			e.stopPropagation();
			var link = b.closest('.hs-app');
			if (link) { entfernenVon(link.getAttribute('data-key')); }
		});
		return b;
	}

	function symbolBauen(k) {
		var symbol = el('span', 'hs-symbol');
		if (istGruppe(k)) {
			symbol.classList.add('hs-gruppensymbol');
			gruppeVon(k).apps.slice(0, 9).forEach(function (m) {
				var mini = el('span', 'hs-mini');
				mini.style.setProperty('--hs-grad', grad(m));
				var gl = el('span', 'hs-mini-glyphe');
				gl.style.setProperty('--hs-icon', glypheVon(m));
				mini.appendChild(gl);
				symbol.appendChild(mini);
			});
			symbol.appendChild(minusBauen());
			if (offeneGruppe === k.slice(2)) { symbol.classList.add('hs-ordner-offen'); }
			return symbol;
		}
		symbol.style.setProperty('--hs-grad', grad(k));
		if (istInstall(k)) {
			symbol.classList.add('hs-laedt-symbol');
			var geladen = installierend[k.slice(2)];
			if (geladen && geladen.icon) {
				var gl2 = el('span', 'hs-glyphe');
				gl2.style.setProperty('--hs-icon', 'url("' + geladen.icon + '")');
				symbol.appendChild(gl2);
			} else {
				symbol.appendChild(el('span', 'hs-buchstabe', buchstabe(name(k))));
			}
			symbol.appendChild(el('span', 'hs-ring'));
			return symbol;
		}
		var glyphe = el('span', 'hs-glyphe');
		glyphe.style.setProperty('--hs-icon', glypheVon(k));
		symbol.appendChild(glyphe);
		symbol.appendChild(minusBauen());
		return symbol;
	}

	function signatur(k) { return istGruppe(k) ? gruppeVon(k).apps.join(',') : (istInstall(k) ? 'i' : ''); }

	// Eigenschaften des Knotens nach der Art des Schlüssels (auch wenn aus „i:app“ die App wird oder aus einem Symbol eine Gruppe)
	function knotenEinrichten(link, k) {
		link.classList.toggle('hs-gruppe', istGruppe(k));
		link.classList.toggle('hs-laedt', istInstall(k));
		link.removeAttribute('data-app');
		link.removeAttribute('data-gruppe');
		link.removeAttribute('role');
		link.removeAttribute('aria-busy');
		if (istGruppe(k)) { link.setAttribute('data-gruppe', k.slice(2)); link.href = '#'; link.setAttribute('role', 'button'); }
		else if (istX(k)) { link.href = '#'; link.setAttribute('role', 'button'); }
		else if (istInstall(k)) { link.href = '#'; link.setAttribute('role', 'button'); link.setAttribute('aria-busy', 'true'); }
		else { link.setAttribute('data-app', k); link.href = appsNachId[k].href; }
		link.setAttribute('data-sig', signatur(k));
	}

	function symbolErneuern(link, k) {
		var alt = link.querySelector('.hs-symbol');
		link.replaceChild(symbolBauen(k), alt);
		link.querySelector('.hs-name').textContent = name(k);
		link.setAttribute('data-sig', signatur(k));
	}

	function knotenBauen(k, i) {
		var link = el('a', 'hs-app');
		link.draggable = false;
		link.setAttribute('data-key', k);
		knotenEinrichten(link, k);
		link.style.setProperty('--i', String(i));
		// Jedes Symbol wackelt für sich: eigene Phase, Dauer und eine von zwei Richtungen (wie auf dem iPhone)
		link.classList.add(Math.random() < 0.5 ? 'hs-w1' : 'hs-w2');
		link.style.setProperty('--hs-wv', '-' + (Math.random() * 0.3).toFixed(2) + 's');
		link.style.setProperty('--hs-wd', (0.22 + Math.random() * 0.08).toFixed(3) + 's');
		link.appendChild(symbolBauen(k));
		link.appendChild(el('span', 'hs-name', name(k)));
		link.addEventListener('pointerdown', function (e) { ziehStart(e, link); });
		link.addEventListener('click', function (e) { klick(e, link); });
		link.addEventListener('contextmenu', function (e) {
			e.preventDefault();
			if (zieh && (zieh.aktiv || zieh.menue)) { return; }   // das Halten hat das Menü schon geöffnet
			if (link.closest('.hs-karte')) { bearbeitenAn(); return; }   // im Gruppenfenster gleich zum Bearbeiten
			menueOeffnen(link);
		});
		link.addEventListener('keydown', function (e) { taste(e, link); });
		link.addEventListener('animationend', function (e) { if (e.target === link) { link.classList.remove('hs-erst'); } });
		return link;
	}

	function klick(e, link) {
		var k = link.getAttribute('data-key');
		if (geradeGezogen || istInstall(k)) { e.preventDefault(); return; }
		if (istGruppe(k)) { e.preventDefault(); gruppeOeffnen(gruppeVon(k), link); return; }
		if (bearbeiten) { e.preventDefault(); return; }
		if (istX(k)) { e.preventDefault(); neuAnlegen(k.slice(2)); return; }
		appStarten(e, link);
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
		link.addEventListener('animationend', function (e) { if (e.target === link) { link.classList.remove('hs-erst'); } });
		return link;
	}

	// Erster Aufbau (die Symbole gleiten mit der Ladeanimation herein, siehe apps.css)
	function leisteFuellen() {
		while (leiste.firstChild) { leiste.removeChild(leiste.firstChild); }
		modell.reihe.forEach(function (k, i) { var n = knotenBauen(k, i); n.classList.add('hs-erst'); leiste.appendChild(n); });
		plusKnoten = plusBauen(modell.reihe.length);
		plusKnoten.classList.add('hs-erst');
		leiste.appendChild(plusKnoten);
	}

	// ---------- Abgleich: Symbole kommen mit Sprung herein, gehen schrumpfend weg, die anderen gleiten ----------
	function poppen(knoten) {
		bewege(knoten, [{ transform: 'scale(0.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { dauer: 560, kurve: feder(0.55, 0.56) });
	}
	function symbolPoppen(knoten) {
		var s = knoten.querySelector('.hs-symbol');
		if (s) { bewege(s, [{ transform: 'scale(0.78)' }, { transform: 'none' }], { dauer: 520, kurve: feder(0.5, 0.52) }); }
	}
	function entfaellt(knoten, still) {
		if (still || kleinBewegung) { knoten.remove(); return; }
		var r = knoten.getBoundingClientRect();
		var geist = el('div', 'hs-weg');
		geist.style.left = r.left + 'px';
		geist.style.top = r.top + 'px';
		geist.style.width = r.width + 'px';
		geist.appendChild(knoten.querySelector('.hs-symbol').cloneNode(true));
		geist.appendChild(knoten.querySelector('.hs-name').cloneNode(true));
		document.body.appendChild(geist);
		knoten.remove();
		bewege(geist, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0.2)', opacity: 0 }], { dauer: 300, kurve: 'ease-in', fill: 'forwards' }).finished
			.then(function () { geist.remove(); }, function () { geist.remove(); });
	}

	// behaelter: die Leiste oder das Raster eines Gruppenfensters; soll: die gewünschten Schlüssel in Reihenfolge
	// opt.umbenennen: { alterSchluessel: neuerSchluessel } wandelt einen Knoten am Platz um (aus zwei Symbolen wird eine Gruppe,
	//                 aus dem Ladesymbol die fertige App); opt.stillWeg: Schlüssel ohne Abgangsanimation;
	//                 opt.platz: Schlüssel, deren neuer Knoten gleich der leere Platz unter dem Finger ist
	function abgleichen(behaelter, soll, opt) {
		opt = opt || {};
		var kinder = Array.prototype.slice.call(behaelter.children);
		var vorher = kinder.map(function (k) { return k.getBoundingClientRect(); });
		var alt = {};
		kinder.forEach(function (k) { var s = k.getAttribute('data-key'); if (s && s !== 'plus') { alt[s] = k; } });
		var umbenennen = opt.umbenennen || {};
		Object.keys(umbenennen).forEach(function (von) {
			var n = alt[von], nach = umbenennen[von];
			if (!n) { return; }
			delete alt[von];
			n.setAttribute('data-key', nach);
			knotenEinrichten(n, nach);
			symbolErneuern(n, nach);
			alt[nach] = n;
			symbolPoppen(n);
		});
		Object.keys(alt).forEach(function (s) {
			if (soll.indexOf(s) < 0) { entfaellt(alt[s], (opt.stillWeg || []).indexOf(s) >= 0); delete alt[s]; }
		});
		var neue = [];
		var knoten = soll.map(function (s, i) {
			var n = alt[s];
			if (!n) {
				n = knotenBauen(s, i);
				if ((opt.platz || []).indexOf(s) >= 0) { n.classList.add('hs-platz'); } else { neue.push(n); }
			} else {
				if (n.getAttribute('data-sig') !== signatur(s)) { symbolErneuern(n, s); if (istGruppe(s)) { symbolPoppen(n); } }
				if (istGruppe(s)) { n.querySelector('.hs-name').textContent = name(s); }
			}
			return n;
		});
		knoten.forEach(function (n, i) {
			var ist = behaelter.children[i];
			if (ist !== n) { behaelter.insertBefore(n, ist || null); }
		});
		kinder.forEach(function (k, i) {
			if (!k.isConnected) { return; }
			var n = k.getBoundingClientRect(), v = versatz(k);
			var dx = vorher[i].left - (n.left - v.x), dy = vorher[i].top - (n.top - v.y);
			if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { return; }
			if (k.hsFlip) { k.hsFlip.cancel(); }
			k.hsFlip = bewege(k, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { dauer: 440, kurve: feder(0.8, 0.44) });
		});
		neue.forEach(poppen);
	}

	function leisteAbgleichen(opt) {
		var soll = modell.reihe.concat(Object.keys(installierend).map(function (id) { return 'i:' + id; }));
		abgleichen(leiste, soll, opt);
	}
	function gruppenFensterAbgleichen() {
		if (!ansicht || !ansicht.karte) { return; }
		var g = gruppeVon('g:' + ansicht.gruppe);
		if (!g) { schliesseAnsicht(); return; }
		abgleichen(ansicht.karte.querySelector('.hs-karte-apps'), g.apps);
	}
	function aenderungAnzeigen(opt) {
		leisteAbgleichen(opt);
		gruppenFensterAbgleichen();
	}

	// ---------- Bearbeitungsmodus (Symbole wackeln, „−“, oben „+“ und „Fertig“) ----------
	function werkzeugBauen() {
		werkzeug = el('div', 'hs-werkzeug');
		var plus = el('button', 'hs-rund');
		plus.type = 'button';
		plus.setAttribute('aria-label', t('panel'));
		var gl = el('span', 'hs-rund-glyphe');
		gl.style.setProperty('--hs-icon', svgMaske(PFADE.plus));
		plus.appendChild(gl);
		plus.addEventListener('click', function () { panelOeffnen(); });
		var fertig = el('button', 'hs-pille', t('fertig'));
		fertig.type = 'button';
		fertig.addEventListener('click', bearbeitenAus);
		werkzeug.appendChild(plus);
		werkzeug.appendChild(fertig);
		document.body.appendChild(werkzeug);
	}
	function bearbeitenAn() {
		if (bearbeiten) { return; }
		bearbeiten = true;
		if (!werkzeug) { werkzeugBauen(); }
		document.body.classList.add('hs-bearbeiten');
		if (navigator.vibrate && zieh && !zieh.maus) { navigator.vibrate(8); }
	}
	function bearbeitenAus() {
		if (!bearbeiten) { return; }
		bearbeiten = false;
		// Das Wackeln läuft nicht abrupt aus, sondern gleitet in die Ruhelage
		var symbole = Array.prototype.slice.call(document.querySelectorAll('.hs-apps .hs-symbol, .hs-gruppenkarte .hs-symbol'));
		var stand = symbole.map(function (s) { return getComputedStyle(s).transform; });
		document.body.classList.remove('hs-bearbeiten');
		symbole.forEach(function (s, i) {
			if (stand[i] && stand[i] !== 'none') { bewege(s, [{ transform: stand[i] }, { transform: 'none' }], { dauer: 220, kurve: 'ease-out' }); }
		});
	}

	// ---------- Menü beim Halten oder mit der rechten Maustaste ----------
	function menueOeffnen(link) {
		var k = link.getAttribute('data-key');
		if (!k || k === 'plus' || istInstall(k) || link.classList.contains('hs-wahl')) { return; }
		var wurzel = ansichtBasis('hs-menueansicht');
		var r = link.getBoundingClientRect();
		// Das Symbol steht gehoben über der Unschärfe
		var geist = el('div', 'hs-geist hs-still');
		geist.style.width = r.width + 'px';
		geist.style.left = r.left + 'px';
		geist.style.top = r.top + 'px';
		geist.appendChild(link.querySelector('.hs-symbol').cloneNode(true));
		geist.appendChild(link.querySelector('.hs-name').cloneNode(true));
		wurzel.appendChild(geist);
		void geist.offsetWidth;
		geist.classList.add('ist-gehoben');

		var punkte = [];
		if (istGruppe(k)) { punkte.push({ text: t('umbenennen'), pfad: PFADE.stift, tat: function () { gruppeOeffnen(gruppeVon(k), link, { umbenennen: true }); } }); }
		if (!bearbeiten) { punkte.push({ text: t('bearbeiten'), pfad: PFADE.raster, tat: bearbeitenAn }); }
		punkte.push({ text: istGruppe(k) ? t('aufloesen') : t('entfernen'), pfad: istGruppe(k) ? PFADE.aufloesen : PFADE.entfernen, rot: true, tat: function () { entfernenVon(k); } });

		var m = el('div', 'hs-menue');
		m.setAttribute('role', 'menu');
		punkte.forEach(function (p) {
			var b = el('button', 'hs-menue-punkt' + (p.rot ? ' hs-rot' : ''));
			b.type = 'button';
			b.setAttribute('role', 'menuitem');
			b.appendChild(el('span', 'hs-menue-text', p.text));
			var gl = el('span', 'hs-menue-glyphe');
			gl.style.setProperty('--hs-icon', svgMaske(p.pfad));
			b.appendChild(gl);
			b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); schliesseAnsicht(true); p.tat(); });
			m.appendChild(b);
		});
		wurzel.appendChild(m);
		// Platz: unter dem Symbol (samt Namen), sonst darüber; mittig zum Symbol, aber im Bild
		var mb = m.offsetWidth, mh = m.offsetHeight, rand = 12;
		var links = Math.min(Math.max(r.left + r.width / 2 - mb / 2, rand), window.innerWidth - mb - rand);
		var unten = r.bottom + 30, oben = r.top - 12 - mh;
		var drunter = unten + mh + rand <= window.innerHeight || oben < rand;
		m.style.left = links + 'px';
		m.style.top = (drunter ? unten : oben) + 'px';
		m.style.transformOrigin = (r.left + r.width / 2 - links) + 'px ' + (drunter ? '0' : '100%');
		bewege(m, [{ transform: 'scale(0.55)', opacity: 0 }, { transform: 'none', opacity: 1 }], { dauer: 440, kurve: feder(0.62, 0.44) });
		// Der Fokus liegt auf dem Menü selbst (kein Punkt wirkt vorgewählt); Pfeiltasten wählen, Enter löst aus, Esc schließt
		m.tabIndex = -1;
		m.focus({ preventScroll: true });
		m.addEventListener('keydown', function (e) {
			var alle = Array.prototype.slice.call(m.querySelectorAll('.hs-menue-punkt')), i = alle.indexOf(document.activeElement);
			if (e.key === 'ArrowDown') { e.preventDefault(); alle[(i + 1) % alle.length].focus(); }
			else if (e.key === 'ArrowUp') { e.preventDefault(); alle[i < 0 ? alle.length - 1 : (i + alle.length - 1) % alle.length].focus(); }
		});
		if (navigator.vibrate && zieh && !zieh.maus) { navigator.vibrate(10); }
	}

	// „−“, Menü und Mülleimer: eine App oder Verknüpfung verschwindet von der Startseite, eine Gruppe löst sich auf
	function entfernenVon(k) {
		if (istGruppe(k)) { gruppeAufloesen(k); } else { ausblenden(k); }
	}

	// ---------- Ziehen mit Maus und Finger ----------
	function ziehStart(e, link) {
		if (e.button !== undefined && e.button !== 0) { return; }
		if (zieh) { return; }
		var k = link.getAttribute('data-key');
		if (!k || k === 'plus' || istInstall(k) || link.classList.contains('hs-wahl')) { return; }
		var z = zieh = {
			link: link, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY,
			aktiv: false, timer: null, maus: e.pointerType === 'mouse', geist: null, reihe: null,
			schluessel: k, karte: link.closest('.hs-karte'), gruppeZiel: null, gruppeTimer: null, muell: false, menue: false
		};
		if (!z.maus && !bearbeiten) {
			// Finger: Halten öffnet das Menü; zieht man danach weiter, hebt sich das Symbol (sonst würde jedes Wischen zum Ziehen)
			z.timer = setTimeout(function () {
				z.timer = null;
				if (zieh !== z || z.aktiv) { return; }
				if (z.karte) { bearbeitenAn(); return; }   // im Gruppenfenster gleich zum Bearbeiten (kein Menü über dem Fenster)
				z.menue = true;
				menueOeffnen(z.link);
			}, 450);
		}
		document.addEventListener('pointermove', ziehBewegen);
		document.addEventListener('pointerup', ziehEnde);
		document.addEventListener('pointercancel', ziehAbbruch);
	}

	function aktivieren() {
		var link = zieh.link;
		var r = link.getBoundingClientRect();
		if (zieh.timer) { clearTimeout(zieh.timer); zieh.timer = null; }
		if (zieh.menue) { schliesseAnsicht(true); zieh.menue = false; }
		zieh.aktiv = true;
		zieh.reihe = zieh.karte ? null : modell.reihe.join(',');
		zieh.dx = zieh.x0 - r.left;
		zieh.dy = zieh.y0 - r.top;
		zieh.mw = r.width / 2;                                              // Mitte des Symbols im Knoten (das Namensfeld liegt darunter)
		zieh.mh = link.querySelector('.hs-symbol').offsetHeight / 2;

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

		bearbeitenAn();   // wie auf dem iPhone: wer ein Symbol anhebt, schaltet alles auf Wackeln
		link.classList.add('hs-platz');
		document.body.classList.add('hs-ziehen');
		// Mülleimer: erscheint beim Ziehen eines Symbols (Gruppen löst man mit „−“ auf)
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

	// Platz eines Symbols ohne die laufende Bewegung (das Nachrücken verschiebt es per transform zum Endplatz)
	function endplatz(k) {
		var r = k.getBoundingClientRect(), v = versatz(k);
		return { left: r.left - v.x, top: r.top - v.y, width: r.width, height: r.height };
	}

	function gruppeZielLoesen() {
		if (zieh.gruppeTimer) { clearTimeout(zieh.gruppeTimer); zieh.gruppeTimer = null; }
		if (zieh.gruppeZiel) {
			zieh.gruppeZiel.classList.remove('hs-gruppieren');
			zieh.geist.classList.remove('hs-geist-ziel');
			zieh.gruppeZiel = null;
		}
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
		if (zieh.karte) { gruppenFensterFolgen(); return; }
		// Wie auf dem iPhone zählt die Mitte des gezogenen Symbols, nicht der Zeiger: Deckt es die Hälfte eines Nachbarn ab, rücken die
		// anderen sofort nach (ohne Verweilzeit). Nur in der Mitte eines Symbols (±20 %) wartet es 0,45 s und macht daraus eine Gruppe.
		// Gesucht wird nach den Endplätzen, nicht mit elementFromPoint: Sonst gleitet ein gerade verschobenes Symbol während seiner
		// Bewegung wieder unter den Zeiger und wird zurückgetauscht (Zappeln, Matthias 10.12.2026).
		var wahl = sortierWahl(leiste, !istGruppe(zieh.schluessel));
		if (wahl.art === 'gruppe') {
			var ziel = wahl.knoten;
			if (zieh.gruppeZiel !== ziel && !zieh.gruppeTimer) {
				zieh.gruppeTimer = setTimeout(function () {
					zieh.gruppeTimer = null;
					if (!zieh) { return; }
					zieh.gruppeZiel = ziel;
					ziel.classList.add('hs-gruppieren');
					zieh.geist.classList.add('hs-geist-ziel');
					if (!zieh.maus && navigator.vibrate) { navigator.vibrate(8); }
				}, 450);
			}
			return;
		}
		gruppeZielLoesen();
		if (wahl.art !== 'tausch') { return; }
		var kinder = Array.prototype.slice.call(leiste.children);
		var von = kinder.indexOf(zieh.link), nach = kinder.indexOf(wahl.knoten);
		nachruecken(leiste, function () {
			leiste.insertBefore(zieh.link, nach > von ? wahl.knoten.nextSibling : wahl.knoten);
		});
	}

	// Mitte des gezogenen Symbols auf dem Bildschirm (so, wie es unter dem Finger liegt)
	function symbolMitte() {
		return { x: zieh.x - zieh.dx + zieh.mw, y: zieh.y - zieh.dy + zieh.mh };
	}
	function platzMitte(k) {
		var r = endplatz(k), s = k.querySelector('.hs-symbol');
		return { x: r.left + r.width / 2, y: r.top + (s ? s.offsetHeight : r.height) / 2, b: r.width, h: s ? s.offsetHeight : r.height };
	}
	// Entscheidet beim Ziehen: nichts, Tausch mit dem nächsten Platz oder Gruppe bilden (nur wenn gruppeErlaubt)
	// Das Symbol, dessen Platz der Mitte am nächsten liegt, ist das Ziel; der eigene Platz (Lücke) zählt mit, dann passiert nichts.
	function sortierWahl(behaelter, gruppeErlaubt) {
		var m = symbolMitte(), best = null, bestD = Infinity, pb = null;
		Array.prototype.forEach.call(behaelter.children, function (k) {
			if (k.classList.contains('hs-plus') || k.classList.contains('hs-laedt')) { return; }
			var p = platzMitte(k);
			var d = Math.hypot((m.x - p.x) / p.b, (m.y - p.y) / (p.h * 1.4));
			if (d < bestD) { bestD = d; best = k; pb = p; }
		});
		if (!best || bestD > 1.1 || best === zieh.link) { return { art: 'nichts' }; }
		var pe = platzMitte(zieh.link);
		var ox = m.x - pb.x, oy = m.y - pb.y;
		// Gruppe: Mitte des Ziels (Gruppen verschachteln nicht, ein Symbol kann aber in eine Gruppe)
		if (gruppeErlaubt && Math.abs(ox) < pb.b * 0.2 && Math.abs(oy) < pb.h * 0.2) { return { art: 'gruppe', knoten: best }; }
		// Tausch: Die Mitte liegt schon hinter der Mitte des Ziels, vom eigenen Platz aus gesehen
		var ux = pb.x - pe.x, uy = pb.y - pe.y, l = Math.hypot(ux, uy) || 1;
		var hinter = (ox * ux + oy * uy) / l;
		var schwelle = gruppeErlaubt ? pb.b * 0.2 : 0;   // im Gruppenfenster gibt es keine Mitte für Gruppen: sofort hinter der Mitte
		return hinter > schwelle || (!gruppeErlaubt && hinter > 0) ? { art: 'tausch', knoten: best } : { art: 'warten', knoten: best };
	}

	// Aus einem Gruppenfenster gezogen: innen umsortieren, außerhalb die Gruppe verlassen
	function gruppenFensterFolgen() {
		var kr = zieh.karte.getBoundingClientRect();
		var drin = zieh.x >= kr.left && zieh.x <= kr.right && zieh.y >= kr.top && zieh.y <= kr.bottom;
		if (!drin) { ausGruppeZiehen(); return; }
		var raster = zieh.karte.querySelector('.hs-karte-apps');
		var wahl = sortierWahl(raster, false);
		if (wahl.art !== 'tausch') { return; }
		var kinder = Array.prototype.slice.call(raster.children);
		var von = kinder.indexOf(zieh.link), nach = kinder.indexOf(wahl.knoten);
		nachruecken(raster, function () {
			raster.insertBefore(zieh.link, nach > von ? wahl.knoten.nextSibling : wahl.knoten);
		});
	}

	// Wie auf dem iPhone: Verlässt das Symbol das Gruppenfenster, schließt es sich und das Symbol wird auf der Startseite weitergezogen
	function ausGruppeZiehen() {
		var z = zieh, k = z.schluessel;
		var g = gruppeVon('g:' + z.karte.getAttribute('data-gruppe'));
		if (!g) { return; }
		g.apps = g.apps.filter(function (x) { return x !== k; });
		var stelle = modell.reihe.indexOf('g:' + g.id);
		modell.reihe.splice(stelle + 1, 0, k);
		gruppenAufraeumen();
		z.karte = null;
		schliesseAnsicht();
		leisteAbgleichen({ platz: [k] });
		z.link = leiste.querySelector('[data-key="' + k + '"]');
		z.reihe = null;   // beim Loslassen auf jeden Fall speichern
		z.herausgezogen = true;
		if (z.link) { z.link.classList.add('hs-platz'); }
		else { ziehAbbruch(); }
	}

	function ziehBewegen(e) {
		if (!zieh) { return; }
		zieh.x = e.clientX;
		zieh.y = e.clientY;
		var weg = Math.abs(zieh.x - zieh.x0) + Math.abs(zieh.y - zieh.y0);
		if (!zieh.aktiv) {
			if (zieh.maus) { if (weg > 6) { aktivieren(); } }
			else if (zieh.menue) { if (weg > 8) { aktivieren(); } }          // nach dem Halten: weiterziehen hebt das Symbol
			else if (bearbeiten) { if (weg > 5) { aktivieren(); } }          // im Bearbeitungsmodus sofort
			else if (weg > 10) { ziehAbbruch(); }                            // Finger wischt: Seite rollen lassen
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
			if (z.link) { z.link.classList.remove('hs-platz'); }
			document.body.classList.remove('hs-ziehen');
			muellZeigen(false);
		}, 280);
	}

	function ziehEnde() {
		if (!zieh) { return; }
		aufraeumen();
		var z = zieh;
		zieh = null;
		if (z.gruppeTimer) { clearTimeout(z.gruppeTimer); }
		if (!z.aktiv) {
			// Nach dem Halten (Menü offen) soll das Loslassen nichts öffnen
			if (z.menue) { geradeGezogen = true; setTimeout(function () { geradeGezogen = false; }, 150); }
			return;
		}
		geradeGezogen = true;
		setTimeout(function () { geradeGezogen = false; }, 50);

		// 1. in den Mülleimer: ausblenden
		if (z.muell) { geistWeg(z, true); ausblenden(z.schluessel, true); return; }
		// 2. auf die Mitte eines anderen Symbols: Gruppe bilden bzw. dazu
		if (z.gruppeZiel) {
			var zielKey = z.gruppeZiel.getAttribute('data-key');
			z.gruppeZiel.classList.remove('hs-gruppieren');
			geistWeg(z, true);
			gruppieren(z.schluessel, zielKey);
			return;
		}
		// 3. neuer Platz in der Reihe oder im Gruppenfenster: das Symbol gleitet dorthin und setzt sich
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
		}, 300);

		if (z.karte) {
			var g = gruppeVon('g:' + z.karte.getAttribute('data-gruppe'));
			var neu = Array.prototype.map.call(z.karte.querySelector('.hs-karte-apps').children, function (c) { return c.getAttribute('data-key'); });
			if (g && neu.join(',') !== g.apps.join(',')) { g.apps = neu; leisteAbgleichen(); speichern(); }
			return;
		}
		modellAusDom();
		if (z.herausgezogen || modell.reihe.join(',') !== z.reihe) { speichern(); }
	}

	function ziehAbbruch() {
		if (!zieh) { return; }
		var z = zieh;
		if (z.aktiv) { ziehEnde(); return; }
		aufraeumen();
		zieh = null;
	}

	// ---------- Ausblenden, Hinzufügen, Gruppen ----------
	function ausblenden(k, still) {
		modell.reihe = modell.reihe.filter(function (x) { return x !== k; });
		modell.gruppen.forEach(function (g) { g.apps = g.apps.filter(function (x) { return x !== k; }); });
		if (!istX(k) && !istGruppe(k) && modell.versteckt.indexOf(k) < 0) { modell.versteckt.push(k); }
		gruppenAufraeumen();
		aenderungAnzeigen({ stillWeg: still ? [k] : [] });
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

	function gruppeAufloesen(k) {
		var g = gruppeVon(k);
		if (!g) { return; }
		var stelle = modell.reihe.indexOf(k);
		var inhalt = g.apps.slice();
		modell.reihe.splice.apply(modell.reihe, [stelle, 1].concat(inhalt));
		modell.gruppen = modell.gruppen.filter(function (x) { return x !== g; });
		schliesseAnsicht();
		aenderungAnzeigen();
		speichern();
	}

	function gruppieren(a, b) {
		var g = istGruppe(b) ? gruppeVon(b) : null;
		var neu = !g;
		modell.reihe = modell.reihe.filter(function (x) { return x !== a; });
		if (g) {
			g.apps.push(a);
		} else {
			g = { id: 'g' + Date.now().toString(36), name: t('gruppe'), apps: [b, a] };
			modell.gruppen.push(g);
			modell.reihe[modell.reihe.indexOf(b)] = 'g:' + g.id;
		}
		var um = {};
		if (neu) { um[b] = 'g:' + g.id; }
		leisteAbgleichen({ umbenennen: um, stillWeg: [a] });
		speichern();
		// Wie auf dem iPhone: Die neue Gruppe öffnet sich gleich mit markiertem Namen
		if (neu) {
			setTimeout(function () {
				var knoten = leiste.querySelector('[data-key="g:' + g.id + '"]');
				if (knoten && !zieh && !ansicht) { gruppeOeffnen(g, knoten, { umbenennen: true }); }
			}, 380);
		}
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
		leisteAbgleichen();
		speichern();
	}

	// ---------- Fenster: Gruppe öffnen, Symbole hinzufügen ----------
	var ansicht = null;   // { wurzel, karte, gruppe, schliessen }
	function ansichtTaste(e) {
		if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); schliesseAnsicht(); }
	}
	function ansichtBasis(klasse) {
		schliesseAnsicht(true);
		var wurzel = el('div', 'hs-ansicht ' + (klasse || ''));
		wurzel.addEventListener('pointerdown', function (e) { if (e.target === wurzel) { schliesseAnsicht(); } });
		wurzel.addEventListener('contextmenu', function (e) { e.preventDefault(); });
		document.body.appendChild(wurzel);
		document.addEventListener('keydown', ansichtTaste, true);
		ansicht = { wurzel: wurzel, karte: null, gruppe: null, schliessen: null };
		void wurzel.offsetWidth;
		wurzel.classList.add('hs-ansicht-da');
		return wurzel;
	}
	function schliesseAnsicht(sofort) {
		var a = ansicht;
		if (!a) { return; }
		ansicht = null;
		document.removeEventListener('keydown', ansichtTaste, true);
		if (a.schliessen) { a.schliessen(!!sofort); return; }
		if (sofort || kleinBewegung) { a.wurzel.remove(); return; }
		a.wurzel.classList.remove('hs-ansicht-da');
		a.wurzel.classList.add('hs-ansicht-zu');
		setTimeout(function () { a.wurzel.remove(); }, 300);
	}

	function ordnerSymbol(gruppenId) {
		return leiste.querySelector('[data-gruppe="' + gruppenId + '"] .hs-symbol');
	}

	// Flug zwischen Ordner-Symbol und Gruppenfenster: das Glas wächst aus dem Ordner, die Symbole fliegen von ihren
	// Mini-Plätzen an ihren Platz (rueckwaerts: der Weg zurück beim Schließen)
	function ordnerFlug(karte, ordner, rueckwaerts) {
		var kr = karte.getBoundingClientRect(), fr = ordner.getBoundingClientRect();
		var laufend = [];
		karte.classList.add('hs-fliegt');   // das Raster schneidet sonst die fliegenden Symbole ab (Rollen nur bei vielen Symbolen)
		var glas = karte.querySelector('.hs-glas');
		var sx = fr.width / kr.width, sy = fr.height / kr.height;
		var radius = parseFloat(getComputedStyle(ordner).borderTopLeftRadius) || 17;
		var opt = rueckwaerts ? { dauer: 340, kurve: WEICH, fill: 'forwards', richtung: 'reverse' } : { dauer: 600, kurve: feder(0.74, 0.58), fill: 'backwards' };
		laufend.push(bewege(glas, [
			{ transform: 'translate(' + (fr.left - kr.left) + 'px,' + (fr.top - kr.top) + 'px) scale(' + sx + ',' + sy + ')', borderRadius: (radius / sx) + 'px / ' + (radius / sy) + 'px' },
			{ transform: 'none', borderRadius: '30px / 30px' }
		], opt));
		var minis = ordner.querySelectorAll('.hs-mini');
		Array.prototype.forEach.call(karte.querySelectorAll('.hs-karte-apps .hs-app'), function (app, i) {
			var sym = app.querySelector('.hs-symbol');
			var sr = sym.getBoundingClientRect();
			var zr = i < minis.length ? minis[i].getBoundingClientRect() : { left: fr.left + fr.width / 2 - 2, top: fr.top + fr.height / 2 - 2, width: 4, height: 4 };
			var dx = (zr.left + zr.width / 2) - (sr.left + sr.width / 2), dy = (zr.top + zr.height / 2) - (sr.top + sr.height / 2);
			var s = zr.width / sr.width;
			laufend.push(bewege(app, [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' }, { transform: 'none' }], opt));
			bewege(app.querySelector('.hs-name'), [{ opacity: 0 }, { opacity: 1 }],
				rueckwaerts ? { dauer: 160, kurve: 'ease-in', fill: 'forwards', richtung: 'reverse' } : { dauer: 260, kurve: 'ease-out', verzoegerung: 140, fill: 'backwards' });
		});
		var feld = karte.querySelector('.hs-karte-name');
		bewege(feld, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
			rueckwaerts ? { dauer: 160, kurve: 'ease-in', fill: 'forwards', richtung: 'reverse' } : { dauer: 340, kurve: 'ease-out', verzoegerung: 120, fill: 'backwards' });
		// Fertig, wenn alle Flüge zu Ende sind (nicht nach einer festen Zeit)
		return Promise.all(laufend.map(function (a) { return a.finished; })).catch(function () {}).then(function () { karte.classList.remove('hs-fliegt'); });
	}

	function gruppeOeffnen(g, link, opt) {
		opt = opt || {};
		if (!g) { return; }
		var wurzel = ansichtBasis('hs-gruppenansicht');
		var karte = el('div', 'hs-karte hs-gruppenkarte' + (g.apps.length > 9 ? ' hs-gross' : ''));
		karte.setAttribute('data-gruppe', g.id);
		karte.appendChild(el('div', 'hs-glas'));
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
		var raster = el('div', 'hs-karte-apps' + (g.apps.length > 9 ? ' hs-viele' : ''));
		g.apps.forEach(function (k, i) { raster.appendChild(knotenBauen(k, i)); });
		karte.appendChild(raster);
		wurzel.appendChild(karte);
		ansicht.karte = karte;
		ansicht.gruppe = g.id;
		offeneGruppe = g.id;
		var ordner = ordnerSymbol(g.id);
		if (ordner) {
			ordnerFlug(karte, ordner, false);
			ordner.classList.add('hs-ordner-offen');
		}
		ansicht.schliessen = function (sofort) {
			feld.blur();
			var aktuell = ordnerSymbol(g.id);
			function ende() {
				wurzel.remove();
				offeneGruppe = null;
				Array.prototype.forEach.call(document.querySelectorAll('.hs-ordner-offen'), function (s) { s.classList.remove('hs-ordner-offen'); });
			}
			if (sofort || kleinBewegung) { ende(); return; }
			wurzel.classList.remove('hs-ansicht-da');
			if (aktuell && gruppeVon('g:' + g.id)) { ordnerFlug(karte, aktuell, true).then(ende); }
			else { karte.style.transition = 'opacity 0.25s ease'; karte.style.opacity = '0'; setTimeout(ende, 280); }
		};
		if (opt.umbenennen) { feld.focus(); feld.select(); }
	}

	// ---------- Fenster „Hinzufügen“: Ausgeblendetes, Verknüpfungen und neue Apps ----------
	function segmentBauen(namen, beiWahl) {
		var s = el('div', 'hs-segment');
		s.setAttribute('role', 'tablist');
		var daumen = el('span', 'hs-segment-daumen');
		s.appendChild(daumen);
		var knoepfe = namen.map(function (n, i) {
			var b = el('button', 'hs-segment-knopf', n);
			b.type = 'button';
			b.setAttribute('role', 'tab');
			b.addEventListener('click', function () { wahl(i); });
			s.appendChild(b);
			return b;
		});
		function wahl(i) {
			daumen.style.transform = 'translateX(' + (i * 100) + '%)';
			knoepfe.forEach(function (b, j) { b.classList.toggle('ist-an', i === j); b.setAttribute('aria-selected', i === j ? 'true' : 'false'); });
			beiWahl(i);
		}
		return { wurzel: s, wahl: wahl };
	}

	function panelOeffnen(start) {
		var wurzel = ansichtBasis('hs-panelansicht');
		var karte = el('div', 'hs-karte hs-panel');
		wurzel.appendChild(karte);
		ansicht.karte = null;
		bewege(karte, [{ transform: 'scale(0.9) translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { dauer: 520, kurve: feder(0.7, 0.5) });
		karte.appendChild(el('div', 'hs-karte-titel', t('panel')));

		var apps = el('div', 'hs-bereich');
		var liste = verfuegbar();
		if (!liste.length) { apps.appendChild(el('p', 'hs-karte-leer', t('leer'))); }
		else {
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
					if (!raster.children.length) { apps.textContent = ''; apps.appendChild(el('p', 'hs-karte-leer', t('leer'))); }
				});
				raster.appendChild(link);
			});
			apps.appendChild(raster);
		}
		var neue = el('div', 'hs-bereich hs-store');
		var hatStore = store.ids.length > 0 || (store.admin && !!store.verwaltung);
		if (hatStore) {
			var segment = segmentBauen([t('tab_symbole'), t('tab_apps')], function (i) {
				apps.hidden = i !== 0;
				neue.hidden = i !== 1;
				if (i === 1 && !neue.hsGeladen) { neue.hsGeladen = true; storeFuellen(neue); }
			});
			karte.appendChild(segment.wurzel);
			karte.appendChild(apps);
			karte.appendChild(neue);
			segment.wahl(start === 'apps' ? 1 : 0);
		} else {
			karte.appendChild(apps);
		}
	}

	// ---------- Neue Apps aus dem App-Store (nur vom Administrator freigegebene) ----------
	function storeFuellen(box) {
		box.textContent = '';
		box.appendChild(el('p', 'hs-karte-leer', t('lade_apps')));
		fetch(webwurzel() + '/apps/heimstart/store', { credentials: 'same-origin', headers: { 'OCS-APIRequest': 'true', 'requesttoken': anfrageKopf().requesttoken, 'Accept': 'application/json' } })
			.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
			.then(function (daten) {
				box.textContent = '';
				var apps = (daten.apps || []).filter(function (a) { return !installierend[a.id] && !appsNachId[a.id]; });
				if (!apps.length) { box.appendChild(el('p', 'hs-karte-leer', t('apps_leer'))); }
				apps.forEach(function (a, i) { box.appendChild(storeZeile(a, i)); });
				storeFuss(box);
			})
			.catch(function () {
				box.textContent = '';
				box.appendChild(el('p', 'hs-karte-leer', t('apps_fehler')));
				storeFuss(box);
			});
	}
	function storeFuss(box) {
		if (!store.admin || !store.verwaltung) { return; }
		var a = el('a', 'hs-store-frei', t('freigeben'));
		a.href = store.verwaltung;
		box.appendChild(a);
	}
	function storeZeile(a, i) {
		var z = el('div', 'hs-store-zeile');
		z.style.setProperty('--i', String(i));
		var sym = el('span', 'hs-symbol hs-klein');
		sym.style.setProperty('--hs-grad', farbe(a.id));
		sym.appendChild(el('span', 'hs-buchstabe', buchstabe(a.name)));
		z.appendChild(sym);
		// Das echte Symbol der App kommt vom Server (aus ihrem Archiv, dauert beim ersten Mal ein paar Sekunden); bis dahin der Buchstabe
		if (a.icon) {
			var bild = new Image();
			bild.onload = function () {
				a.iconDa = true;
				sym.textContent = '';
				var gl = el('span', 'hs-glyphe');
				gl.style.setProperty('--hs-icon', 'url("' + a.icon + '")');
				sym.appendChild(gl);
			};
			bild.src = a.icon;
		}
		var text = el('div', 'hs-store-text');
		text.appendChild(el('div', 'hs-store-name', a.name));
		if (a.summary) { text.appendChild(el('div', 'hs-store-info', a.summary)); }
		z.appendChild(text);
		var knopf = el('button', 'hs-laden', t('laden'));
		knopf.type = 'button';
		knopf.addEventListener('click', function () { installieren(a); });
		z.appendChild(knopf);
		return z;
	}

	// Auf der Startseite erscheint sofort ein abgedunkeltes Symbol mit Ring; ist die App da, springt es auf und wird zur App
	function installieren(a) {
		if (installierend[a.id]) { return; }
		installierend[a.id] = { name: a.name, icon: a.iconDa ? a.icon : null };
		schliesseAnsicht();
		leisteAbgleichen();
		fetch(webwurzel() + '/apps/heimstart/store/installieren', {
			method: 'POST', credentials: 'same-origin', headers: anfrageKopf(), body: JSON.stringify({ app: a.id })
		}).then(function (r) {
			return r.json().catch(function () { return {}; }).then(function (d) {
				if (!r.ok) { var f = new Error(d.fehler || 'fehler'); f.code = r.status === 429 ? 'zuviel' : d.fehler; throw f; }
				return d;
			});
		}).then(function (d) {
			installFertig(a, d.eintrag);
		}).catch(function (f) {
			delete installierend[a.id];
			leisteAbgleichen();
			var meldungen = { nicht_freigegeben: 'install_nicht_frei', gesperrt: 'install_gesperrt', store_aus: 'install_store_aus', zuviel: 'install_zuviel' };
			meldung(t(meldungen[f && f.code] || 'install_fehler').replace('{n}', a.name));
		});
	}
	function installFertig(a, eintrag) {
		delete installierend[a.id];
		store.ids = store.ids.filter(function (id) { return id !== a.id; });
		if (!eintrag || !eintrag.id) {
			leisteAbgleichen();
			meldung(t('install_fertig_ohne').replace('{n}', a.name));
			return;
		}
		appsNachId[eintrag.id] = eintrag;
		alleApps.push(eintrag);
		modell.versteckt = modell.versteckt.filter(function (x) { return x !== eintrag.id; });
		var schonDa = modell.reihe.indexOf(eintrag.id) >= 0 || modell.gruppen.some(function (g) { return g.apps.indexOf(eintrag.id) >= 0; });
		if (!schonDa) { modell.reihe.push(eintrag.id); }
		var um = {};
		um['i:' + a.id] = eintrag.id;
		leisteAbgleichen({ umbenennen: um });
		speichern();
	}

	// Tastatur: Alt + Pfeil links/rechts verschiebt die App mit dem Fokus
	function taste(e, link) {
		if (e.key === 'Escape' && bearbeiten && !ansicht) { e.preventDefault(); bearbeitenAus(); return; }
		if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) { return; }
		var behaelter = link.parentNode;
		if (link.closest('.hs-panel')) { return; }
		e.preventDefault();
		var nachbar = e.key === 'ArrowLeft' ? link.previousElementSibling : link.nextElementSibling;
		if (!nachbar || nachbar.classList.contains('hs-plus')) { return; }
		nachruecken(behaelter, function () {
			behaelter.insertBefore(link, e.key === 'ArrowLeft' ? nachbar : nachbar.nextSibling);
		});
		link.focus();
		if (behaelter === leiste) { modellAusDom(); }
		else {
			var g = gruppeVon('g:' + link.closest('.hs-karte').getAttribute('data-gruppe'));
			if (g) { g.apps = Array.prototype.map.call(behaelter.children, function (c) { return c.getAttribute('data-key'); }); leisteAbgleichen(); }
		}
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
		// Intro: Beim Klick auf „Cloud“ in der Kopfleiste (Cookie hs_intro passt zur Sitzung) fällt das Logo weg, nur die Fläche in
		// Hintergrundfarbe blendet aus, sobald alles da ist. Das Cookie hält 30 Minuten und verlängert sich bei jedem Aufruf.
		var intro = startdaten('intro');
		if (intro && intro.aus) { INTRO_MS = 0; }
		if (intro && intro.marke) {
			document.cookie = 'hs_intro=' + intro.marke + '; path=/; max-age=1800; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
		}
		var s = startdaten('store');
		if (s) { store = { ids: Array.isArray(s.ids) ? s.ids : [], admin: !!s.admin, verwaltung: String(s.verwaltung || '') }; }
		modellBauen(apps);
		// Federkurven als Variablen für das CSS (Drücken, Loslassen, Schweben)
		document.body.style.setProperty('--hs-feder', feder(0.66, 0.5));
		document.body.style.setProperty('--hs-feder-weich', feder(0.85, 0.4));

		buehne = el('div', 'hs-buehne');
		buehne.id = 'hs-buehne';
		buehne.appendChild(el('div', 'hs-ki-platz'));

		leiste = el('nav', 'hs-apps');
		leiste.setAttribute('aria-label', t('leiste'));
		leisteFuellen();
		// Lang drücken öffnet sonst das Kontextmenü (Handy) bzw. zieht den Link heraus
		leiste.addEventListener('dragstart', function (e) { e.preventDefault(); });
		// Während des Ziehens mit dem Finger nicht die Seite rollen
		document.addEventListener('touchmove', function (e) { if (zieh && zieh.aktiv) { e.preventDefault(); } }, { passive: false });

		buehne.appendChild(leiste);
		// AGPL: Wer die Seite im Netz nutzt, bekommt den Quelltext dieser App (Link klein, ganz unten am Fensterrand)
		var quelle = el('a', 'hs-quelle', t('quelle'));
		quelle.href = 'https://github.com/matzemitglatze/heimstart';
		quelle.target = '_blank';
		quelle.rel = 'noopener noreferrer';
		buehne.appendChild(quelle);

		// Tippen auf freie Fläche und Esc beenden den Bearbeitungsmodus
		document.addEventListener('pointerdown', function (e) {
			if (!bearbeiten || zieh) { return; }
			if (e.target.closest && e.target.closest('.hs-app, .hs-werkzeug, .hs-ansicht, .hs-menue, .hs-muell, .hs-geist')) { return; }
			bearbeitenAus();
		}, true);
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && bearbeiten && !ansicht) { bearbeitenAus(); }
		});
		// Zurück aus der App (Seite kommt aus dem Zwischenspeicher): Startseite wieder zeigen
		window.addEventListener('pageshow', function (e) { if (e.persisted) { startAufraeumen(); } });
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
