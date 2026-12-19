/*
 * Kontenübersicht für Administratoren (heimstart 0.13.0, 19.12.2026, Matthias: „Die Admins der Cloud sollen eine Übersicht der Metadaten
 * der Konten haben“): Einstellungen → Verwaltung → Kontenübersicht. Daten aus GET /apps/heimstart/konten (Service/Uebersicht.php).
 *
 * Aufbau: vier Kennzahlen, darunter eine Tabelle je Konto (zuletzt aktiv, Speicher mit dünnem geteiltem Balken nach Art der Dateien,
 * KI-Nutzung der letzten 30 Tage, Sicherheit). Ein Klick auf den Balken klappt die Zahlen je Art auf (Größe und Anzahl). Farben der Arten:
 * die geprüfte Standardpalette (Reihenfolge blau, orange, türkis, gelb, magenta), hell und dunkel; Zahlen stehen immer auch als Text daneben.
 * Bewusst keine Dateinamen, keine Inhalte, keine Uhrzeiten (siehe Uebersicht.php).
 */
(function () {
	'use strict';

	var TEXTE = {
		de: { dateien_1: '1 Datei', anfragen_1: '1 Anfrage', links_1: '1 öffentlicher Link', geraete_1: '1 Gerät oder App',
			titel: 'Kontenübersicht', einleitung: 'Speicher, letzte Aktivität, KI-Nutzung und Sicherheit je Konto. Nur Mengen und Tage: keine Dateinamen, keine Inhalte, keine Gespräche, keine Uhrzeiten.',
			hinweis: 'Sag deinem Team, dass es diese Übersicht gibt. Gibt es einen Betriebsrat, stimme die Auswertung vorher mit ihm ab.',
			lade: 'Die Übersicht wird berechnet …', fehler: 'Die Übersicht ließ sich nicht laden.', neu_laden: 'Neu berechnen', stand: 'Stand: {z}',
			k_konten: 'Konten', k_konten_unter: '{a} in 30 Tagen aktiv', k_deaktiviert: '{n} deaktiviert',
			k_speicher: 'Speicher belegt', k_speicher_unter: 'Platte: {f} von {g} frei', k_speicher_ohne: 'Konten, Team-Ordner, Papierkorb und Versionen',
			k_ki: 'KI-Anfragen, 30 Tage', k_ki_unter: '{t} Tokens · {s} mit eigenem Schlüssel', k_2fa: 'Ohne Zwei-Faktor', k_2fa_unter: '{l} öffentliche Links',
			s_konto: 'Konto', s_aktiv: 'Zuletzt aktiv', s_speicher: 'Speicher', s_ki: 'KI, 30 Tage', s_sicherheit: 'Sicherheit',
			suche: 'Konten filtern …', admin: 'Admin', deaktiviert: 'deaktiviert', nie: 'nie', inaktiv: 'inaktiv',
			von: '{b} von {k}', dateien: '{n} Dateien', papierkorb: 'Papierkorb', versionen: 'Versionen', aufklappen: 'Speicher nach Art: aufklappen',
			anfragen: '{n} Anfragen', tokens: '{n} Tokens', weitere: '{n} Tokens in anderen KI-Funktionen', schluessel: 'eigener Schlüssel',
			zf_an: 'Zwei-Faktor an', zf_aus: 'Zwei-Faktor aus', links: '{n} öffentliche Links', geraete: '{n} Geräte und Apps',
			teamordner: 'Team-Ordner', keine: 'Keine Konten gefunden.', grenze: 'Mehr als 5000 Konten: die Liste zeigt nur die ersten 5000.',
			text: 'Texte', tabellen: 'Tabellen', praesentationen: 'Präsentationen', pdf: 'PDF', bilder: 'Bilder', videos: 'Videos', audio: 'Audio', sonstige: 'Sonstiges', dokumente: 'Dokumente' },
		en: { dateien_1: '1 file', anfragen_1: '1 request', links_1: '1 public link', geraete_1: '1 device or app',
			titel: 'Account overview', einleitung: 'Storage, last activity, AI usage and security per account. Only amounts and days: no file names, no content, no conversations, no times of day.',
			hinweis: 'Tell your team that this overview exists. If there is a works council, agree on its use with them first.',
			lade: 'Calculating the overview …', fehler: 'The overview could not be loaded.', neu_laden: 'Recalculate', stand: 'As of {z}',
			k_konten: 'Accounts', k_konten_unter: '{a} active in the last 30 days', k_deaktiviert: '{n} disabled',
			k_speicher: 'Storage used', k_speicher_unter: 'Disk: {f} of {g} free', k_speicher_ohne: 'Accounts, team folders, trash and versions',
			k_ki: 'AI requests, 30 days', k_ki_unter: '{t} tokens · {s} with their own key', k_2fa: 'Without two-factor', k_2fa_unter: '{l} public links',
			s_konto: 'Account', s_aktiv: 'Last active', s_speicher: 'Storage', s_ki: 'AI, 30 days', s_sicherheit: 'Security',
			suche: 'Filter accounts …', admin: 'Admin', deaktiviert: 'disabled', nie: 'never', inaktiv: 'inactive',
			von: '{b} of {k}', dateien: '{n} files', papierkorb: 'Trash', versionen: 'Versions', aufklappen: 'Storage by type: expand',
			anfragen: '{n} requests', tokens: '{n} tokens', weitere: '{n} tokens in other AI features', schluessel: 'own key',
			zf_an: 'Two-factor on', zf_aus: 'Two-factor off', links: '{n} public links', geraete: '{n} devices and apps',
			teamordner: 'Team folders', keine: 'No accounts found.', grenze: 'More than 5000 accounts: the list shows only the first 5000.',
			text: 'Text', tabellen: 'Spreadsheets', praesentationen: 'Presentations', pdf: 'PDF', bilder: 'Images', videos: 'Videos', audio: 'Audio', sonstige: 'Other', dokumente: 'Documents' },
		es: { dateien_1: '1 archivo', anfragen_1: '1 consulta', links_1: '1 enlace público', geraete_1: '1 dispositivo o app',
			titel: 'Resumen de cuentas', einleitung: 'Almacenamiento, última actividad, uso de IA y seguridad por cuenta. Solo cantidades y días: sin nombres de archivo, sin contenidos, sin conversaciones, sin horas.',
			hinweis: 'Informa a tu equipo de que existe este resumen. Si hay representación de los trabajadores, acuerda antes su uso con ella.',
			lade: 'Calculando el resumen …', fehler: 'No se pudo cargar el resumen.', neu_laden: 'Volver a calcular', stand: 'Datos de {z}',
			k_konten: 'Cuentas', k_konten_unter: '{a} activas en los últimos 30 días', k_deaktiviert: '{n} desactivadas',
			k_speicher: 'Almacenamiento usado', k_speicher_unter: 'Disco: {f} libres de {g}', k_speicher_ohne: 'Cuentas, carpetas de equipo, papelera y versiones',
			k_ki: 'Consultas de IA, 30 días', k_ki_unter: '{t} tokens · {s} con clave propia', k_2fa: 'Sin doble factor', k_2fa_unter: '{l} enlaces públicos',
			s_konto: 'Cuenta', s_aktiv: 'Última actividad', s_speicher: 'Almacenamiento', s_ki: 'IA, 30 días', s_sicherheit: 'Seguridad',
			suche: 'Filtrar cuentas …', admin: 'Admin', deaktiviert: 'desactivada', nie: 'nunca', inaktiv: 'inactiva',
			von: '{b} de {k}', dateien: '{n} archivos', papierkorb: 'Papelera', versionen: 'Versiones', aufklappen: 'Almacenamiento por tipo: desplegar',
			anfragen: '{n} consultas', tokens: '{n} tokens', weitere: '{n} tokens en otras funciones de IA', schluessel: 'clave propia',
			zf_an: 'Doble factor activado', zf_aus: 'Doble factor desactivado', links: '{n} enlaces públicos', geraete: '{n} dispositivos y apps',
			teamordner: 'Carpetas de equipo', keine: 'No se encontraron cuentas.', grenze: 'Más de 5000 cuentas: la lista muestra solo las primeras 5000.',
			text: 'Textos', tabellen: 'Hojas de cálculo', praesentationen: 'Presentaciones', pdf: 'PDF', bilder: 'Imágenes', videos: 'Vídeos', audio: 'Audio', sonstige: 'Otros', dokumente: 'Documentos' },
		fr: { dateien_1: '1 fichier', anfragen_1: '1 requête', links_1: '1 lien public', geraete_1: '1 appareil ou app',
			titel: 'Vue des comptes', einleitung: "Stockage, dernière activité, usage de l'IA et sécurité par compte. Seulement des quantités et des jours : pas de noms de fichiers, pas de contenus, pas de conversations, pas d'heures.",
			hinweis: "Dis à ton équipe que cette vue existe. S'il y a un CSE, consulte-le d'abord sur son usage.",
			lade: 'Calcul de la vue …', fehler: "La vue n'a pas pu être chargée.", neu_laden: 'Recalculer', stand: 'État du {z}',
			k_konten: 'Comptes', k_konten_unter: '{a} actifs ces 30 derniers jours', k_deaktiviert: '{n} désactivés',
			k_speicher: 'Stockage utilisé', k_speicher_unter: 'Disque : {f} libres sur {g}', k_speicher_ohne: "Comptes, dossiers d'équipe, corbeille et versions",
			k_ki: 'Requêtes IA, 30 jours', k_ki_unter: '{t} jetons · {s} avec leur propre clé', k_2fa: 'Sans double facteur', k_2fa_unter: '{l} liens publics',
			s_konto: 'Compte', s_aktiv: 'Dernière activité', s_speicher: 'Stockage', s_ki: 'IA, 30 jours', s_sicherheit: 'Sécurité',
			suche: 'Filtrer les comptes …', admin: 'Admin', deaktiviert: 'désactivé', nie: 'jamais', inaktiv: 'inactif',
			von: '{b} sur {k}', dateien: '{n} fichiers', papierkorb: 'Corbeille', versionen: 'Versions', aufklappen: 'Stockage par type : déplier',
			anfragen: '{n} requêtes', tokens: '{n} jetons', weitere: "{n} jetons dans d'autres fonctions IA", schluessel: 'clé propre',
			zf_an: 'Double facteur activé', zf_aus: 'Double facteur désactivé', links: '{n} liens publics', geraete: '{n} appareils et apps',
			teamordner: "Dossiers d'équipe", keine: 'Aucun compte trouvé.', grenze: 'Plus de 5000 comptes : la liste ne montre que les 5000 premiers.',
			text: 'Textes', tabellen: 'Tableurs', praesentationen: 'Présentations', pdf: 'PDF', bilder: 'Images', videos: 'Vidéos', audio: 'Audio', sonstige: 'Autres', dokumente: 'Documents' }
	};
	var SPRACHE = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
	if (!TEXTE[SPRACHE]) { SPRACHE = 'en'; }
	function t(k) { var tab = TEXTE[SPRACHE]; return tab[k] !== undefined ? tab[k] : TEXTE.de[k]; }
	// Einzahl: Schlüssel mit _1, wenn n genau 1 ist (sonst „1 Dateien“)
	function tz(k, n) { return n === 1 && TEXTE.de[k + '_1'] !== undefined ? t(k + '_1') : tn(k, { n: zahl.format(n) }); }
	function tn(k, werte) { var s = t(k); Object.keys(werte).forEach(function (w) { s = s.split('{' + w + '}').join(werte[w]); }); return s; }
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}
	function adresse(pfad) { return ((window.OC && OC.webroot) || '') + pfad; }

	// Arten im Balken: fünf Gruppen in fester Reihenfolge (Farbe folgt der Art, nie dem Rang); die feinen Arten nur in der aufgeklappten Liste
	var GRUPPEN = [
		{ id: 'dokumente', arten: ['text', 'tabellen', 'praesentationen', 'pdf'] },
		{ id: 'bilder', arten: ['bilder'] },
		{ id: 'videos', arten: ['videos'] },
		{ id: 'audio', arten: ['audio'] },
		{ id: 'sonstige', arten: ['sonstige'] }
	];
	var ARTEN = ['text', 'tabellen', 'praesentationen', 'pdf', 'bilder', 'videos', 'audio', 'sonstige'];

	var zahl = new Intl.NumberFormat(SPRACHE);
	var kompakt = new Intl.NumberFormat(SPRACHE, { notation: 'compact', maximumFractionDigits: 1 });
	var relativ = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat(SPRACHE, { numeric: 'auto' }) : null;
	function groesse(b) {
		var einheiten = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
		b = Math.max(0, b || 0);
		while (b >= 1024 && i < einheiten.length - 1) { b /= 1024; i++; }
		return new Intl.NumberFormat(SPRACHE, { maximumFractionDigits: b < 10 && i > 0 ? 1 : 0 }).format(b) + ' ' + einheiten[i];
	}
	function wann(tag) {
		if (!tag) { return t('nie'); }
		var heute = new Date(); heute.setHours(0, 0, 0, 0);
		var tage = Math.round((heute.getTime() / 1000 - tag) / 86400);
		if (!relativ) { return new Date(tag * 1000).toLocaleDateString(SPRACHE); }
		if (tage < 31) { return relativ.format(-Math.max(0, tage), 'day'); }
		if (tage < 365) { return relativ.format(-Math.round(tage / 30), 'month'); }
		return relativ.format(-Math.round(tage / 365), 'year');
	}
	function tageHer(tag) { if (!tag) { return Infinity; } return (Date.now() / 1000 - tag) / 86400; }

	var wurzel, inhalt, daten = null, sortierung = { feld: 'belegt', ab: true }, filter = '', offen = {};

	function laden() {
		inhalt.textContent = '';
		inhalt.appendChild(el('p', 'hs-k-hinweis', t('lade')));
		fetch(adresse('/apps/heimstart/konten'), { credentials: 'same-origin', headers: { 'OCS-APIRequest': 'true', 'Accept': 'application/json', 'requesttoken': (window.OC && OC.requestToken) || '' } })
			.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } return r.json(); })
			.then(function (d) { daten = d; zeichnen(); })
			.catch(function () { inhalt.textContent = ''; inhalt.appendChild(el('p', 'hs-k-fehler', t('fehler'))); });
	}

	function summe(liste, f) { return liste.reduce(function (s, k) { return s + (f(k) || 0); }, 0); }

	function kachel(titel, wert, unter, zusatz) {
		var k = el('div', 'hs-k-kachel');
		k.appendChild(el('div', 'hs-k-kachel-titel', titel));
		var w = el('div', 'hs-k-kachel-wert', wert);
		k.appendChild(w);
		if (zusatz) { k.appendChild(zusatz); }
		if (unter) { k.appendChild(el('div', 'hs-k-kachel-unter', unter)); }
		return k;
	}

	function kacheln() {
		var konten = daten.konten, box = el('div', 'hs-k-kacheln');
		var aktiv = konten.filter(function (k) { return k.aktiviert && tageHer(k.aktiv) <= 30; }).length;
		var aus = konten.filter(function (k) { return !k.aktiviert; }).length;
		var unterKonten = tn('k_konten_unter', { a: zahl.format(aktiv) }) + (aus ? ' · ' + tn('k_deaktiviert', { n: zahl.format(aus) }) : '');
		box.appendChild(kachel(t('k_konten'), zahl.format(konten.length), unterKonten));

		var belegt = summe(konten, function (k) { return k.belegt + k.papierkorb + k.versionen; }) + summe(daten.teamordner, function (o) { return o.groesse; });
		var meter = null, unterSpeicher = t('k_speicher_ohne');
		if (daten.platte) {
			var genutzt = 1 - daten.platte.frei / daten.platte.gesamt;
			meter = el('div', 'hs-k-meter' + (genutzt > 0.9 ? ' ist-kritisch' : (genutzt > 0.8 ? ' ist-warnung' : '')));
			meter.setAttribute('role', 'meter');
			meter.setAttribute('aria-valuemin', '0');
			meter.setAttribute('aria-valuemax', '100');
			meter.setAttribute('aria-valuenow', String(Math.round(genutzt * 100)));
			var fuell = el('span', 'hs-k-meter-fuellung');
			fuell.style.width = Math.max(1, Math.round(genutzt * 100)) + '%';
			meter.appendChild(fuell);
			unterSpeicher = tn('k_speicher_unter', { f: groesse(daten.platte.frei), g: groesse(daten.platte.gesamt) });
			meter.setAttribute('aria-label', unterSpeicher);
		}
		box.appendChild(kachel(t('k_speicher'), groesse(belegt), unterSpeicher, meter));

		var anfragen = summe(konten, function (k) { return k.ki.anfragen; });
		var tokens = summe(konten, function (k) { return k.ki.tokens + k.ki.weitere; });
		var schluessel = konten.filter(function (k) { return k.ki.schluessel; }).length;
		box.appendChild(kachel(t('k_ki'), zahl.format(anfragen), tn('k_ki_unter', { t: kompakt.format(tokens), s: zahl.format(schluessel) })));

		var ohne = konten.filter(function (k) { return k.aktiviert && !k.zweiFaktor; }).length;
		var links = summe(konten, function (k) { return k.links; });
		var k4 = kachel(t('k_2fa'), zahl.format(ohne), tn('k_2fa_unter', { l: zahl.format(links) }));
		if (ohne > 0) { k4.classList.add('hat-warnung'); k4.querySelector('.hs-k-kachel-wert').prepend(el('span', 'hs-k-symbol-warnung', '!')); }
		box.appendChild(k4);
		return box;
	}

	function legende() {
		var box = el('div', 'hs-k-legende');
		box.setAttribute('aria-hidden', 'true');   // die Namen stehen auch im aufgeklappten Speicher und im Tooltip jedes Teils
		GRUPPEN.forEach(function (g) {
			var e = el('span', 'hs-k-legende-eintrag');
			e.appendChild(el('span', 'hs-k-farbe hs-k-' + g.id));
			e.appendChild(el('span', '', t(g.id)));
			box.appendChild(e);
		});
		return box;
	}

	function gruppenWerte(k) {
		return GRUPPEN.map(function (g) {
			return { id: g.id, bytes: g.arten.reduce(function (s, a) { return s + (k.arten[a] ? k.arten[a][0] : 0); }, 0) };
		});
	}

	function speicherZelle(k, maxBelegt) {
		var td = el('td', 'hs-k-speicher');
		var kopf = el('div', 'hs-k-zahl');
		kopf.textContent = k.kontingent ? tn('von', { b: groesse(k.belegt), k: groesse(k.kontingent) }) + ' (' + Math.round(100 * k.belegt / k.kontingent) + ' %)' : groesse(k.belegt);
		td.appendChild(kopf);
		var werte = gruppenWerte(k);
		var gesamt = werte.reduce(function (s, w) { return s + w.bytes; }, 0);
		if (gesamt <= 0) {
			// Keine Dateien: kein (leerer, unsichtbarer) Balken zum Aufklappen, Papierkorb und Versionen gleich als Zeile
			[['papierkorb', k.papierkorb], ['versionen', k.versionen]].forEach(function (p) {
				if (p[1]) { td.appendChild(el('div', 'hs-k-leise', t(p[0]) + ': ' + groesse(p[1]))); }
			});
			return td;
		}
		var knopf = el('button', 'hs-k-balkenknopf');
		knopf.type = 'button';
		knopf.setAttribute('aria-expanded', offen[k.uid] ? 'true' : 'false');
		knopf.setAttribute('aria-label', t('aufklappen') + ': ' + werte.filter(function (w) { return w.bytes > 0; })
			.map(function (w) { return t(w.id) + ' ' + groesse(w.bytes); }).join(', '));
		var balken = el('span', 'hs-k-balken');
		balken.style.width = (maxBelegt > 0 ? Math.max(gesamt > 0 ? 3 : 0, 100 * gesamt / maxBelegt) : 0) + '%';
		werte.forEach(function (w) {
			if (w.bytes <= 0) { return; }
			var teil = el('span', 'hs-k-teil hs-k-' + w.id);
			teil.style.flexGrow = String(w.bytes);
			teil.title = t(w.id) + ': ' + groesse(w.bytes) + ' (' + Math.round(100 * w.bytes / gesamt) + ' %)';
			balken.appendChild(teil);
		});
		knopf.appendChild(balken);
		knopf.addEventListener('click', function () { offen[k.uid] = !offen[k.uid]; zeichnen(); });
		td.appendChild(knopf);
		if (offen[k.uid]) {
			var liste = el('ul', 'hs-k-arten');
			ARTEN.forEach(function (a) {
				var w = k.arten[a];
				if (!w || !w[1]) { return; }
				var li = el('li');
				li.appendChild(el('span', 'hs-k-farbe hs-k-' + (GRUPPEN.filter(function (g) { return g.arten.indexOf(a) >= 0; })[0].id)));
				li.appendChild(el('span', 'hs-k-art-name', t(a)));
				li.appendChild(el('span', 'hs-k-art-wert', groesse(w[0]) + ' · ' + tz('dateien', w[1])));
				liste.appendChild(li);
			});
			[['papierkorb', k.papierkorb], ['versionen', k.versionen]].forEach(function (p) {
				if (!p[1]) { return; }
				var li = el('li', 'hs-k-art-neben');
				li.appendChild(el('span', 'hs-k-art-name', t(p[0])));
				li.appendChild(el('span', 'hs-k-art-wert', groesse(p[1])));
				liste.appendChild(li);
			});
			td.appendChild(liste);
		}
		return td;
	}

	function zeile(k, maxBelegt) {
		var tr = el('tr', k.aktiviert ? '' : 'ist-aus');
		var konto = el('td', 'hs-k-konto');
		var bild = el('img', 'hs-k-avatar');
		bild.alt = '';
		bild.loading = 'lazy';
		bild.src = adresse('/index.php/avatar/' + encodeURIComponent(k.uid) + '/64');
		konto.appendChild(bild);
		var namen = el('span', 'hs-k-namen');
		var oben = el('span', 'hs-k-name', k.name || k.uid);
		if (k.admin) { oben.appendChild(el('span', 'hs-k-marke', t('admin'))); }
		if (!k.aktiviert) { oben.appendChild(el('span', 'hs-k-marke', t('deaktiviert'))); }
		namen.appendChild(oben);
		if (k.name && k.name !== k.uid) { namen.appendChild(el('span', 'hs-k-uid', k.uid)); }
		konto.appendChild(namen);
		tr.appendChild(konto);

		var aktiv = el('td', 'hs-k-aktiv');
		aktiv.appendChild(el('span', '', wann(k.aktiv)));
		if (k.aktiviert && tageHer(k.aktiv) > 90) {
			var w = el('span', 'hs-k-status-warnung');
			w.appendChild(el('span', 'hs-k-symbol-warnung', '!'));
			w.appendChild(document.createTextNode(t('inaktiv')));
			aktiv.appendChild(w);
		}
		tr.appendChild(aktiv);

		tr.appendChild(speicherZelle(k, maxBelegt));

		var ki = el('td', 'hs-k-ki');
		ki.appendChild(el('div', 'hs-k-zahl', tz('anfragen', k.ki.anfragen)));
		var kiUnter = el('div', 'hs-k-leise', tn('tokens', { n: kompakt.format(k.ki.tokens) }));
		ki.appendChild(kiUnter);
		if (k.ki.weitere) { ki.appendChild(el('div', 'hs-k-leise', tn('weitere', { n: kompakt.format(k.ki.weitere) }))); }
		if (k.ki.schluessel) { ki.appendChild(el('span', 'hs-k-marke', t('schluessel'))); }
		tr.appendChild(ki);

		var sich = el('td', 'hs-k-sicherheit');
		var zf = el('div', k.zweiFaktor ? 'hs-k-status-gut' : 'hs-k-status-warnung');
		zf.appendChild(el('span', k.zweiFaktor ? 'hs-k-symbol-gut' : 'hs-k-symbol-warnung', k.zweiFaktor ? '✓' : '!'));
		zf.appendChild(document.createTextNode(t(k.zweiFaktor ? 'zf_an' : 'zf_aus')));
		sich.appendChild(zf);
		sich.appendChild(el('div', 'hs-k-leise', tz('links', k.links)));
		sich.appendChild(el('div', 'hs-k-leise', tz('geraete', k.geraete)));
		tr.appendChild(sich);
		return tr;
	}

	var SPALTEN = [['s_konto', 'name'], ['s_aktiv', 'aktiv'], ['s_speicher', 'belegt'], ['s_ki', 'ki'], ['s_sicherheit', null]];
	function wert(k, feld) {
		if (feld === 'name') { return String(k.name || k.uid).toLowerCase(); }
		if (feld === 'ki') { return k.ki.anfragen; }
		return k[feld] || 0;
	}

	function tabelle() {
		var huelle = el('div', 'hs-k-huelle');
		var tab = el('table', 'hs-k-tabelle');
		var kopf = el('thead'), kz = el('tr');
		SPALTEN.forEach(function (s) {
			var th = el('th');
			th.scope = 'col';
			if (s[1]) {
				var b = el('button', 'hs-k-sortieren', t(s[0]));
				b.type = 'button';
				var aktuell = sortierung.feld === s[1];
				th.setAttribute('aria-sort', aktuell ? (sortierung.ab ? 'descending' : 'ascending') : 'none');
				if (aktuell) { b.appendChild(el('span', 'hs-k-pfeil', sortierung.ab ? ' ↓' : ' ↑')); }
				b.addEventListener('click', function () {
					sortierung = { feld: s[1], ab: sortierung.feld === s[1] ? !sortierung.ab : s[1] !== 'name' };
					zeichnen();
				});
				th.appendChild(b);
			} else {
				th.textContent = t(s[0]);
			}
			kz.appendChild(th);
		});
		kopf.appendChild(kz);
		tab.appendChild(kopf);
		var koerper = el('tbody');
		var such = filter.trim().toLowerCase();
		var liste = daten.konten.filter(function (k) { return !such || String(k.name).toLowerCase().indexOf(such) >= 0 || String(k.uid).toLowerCase().indexOf(such) >= 0; });
		liste.sort(function (a, b) {
			var x = wert(a, sortierung.feld), y = wert(b, sortierung.feld);
			var r = x < y ? -1 : (x > y ? 1 : 0);
			return sortierung.ab ? -r : r;
		});
		var maxBelegt = daten.konten.reduce(function (m, k) { return Math.max(m, k.belegt); }, 0);
		liste.forEach(function (k) { koerper.appendChild(zeile(k, maxBelegt)); });
		if (!liste.length) {
			var leer = el('tr'), td = el('td', 'hs-k-leer', t('keine'));
			td.colSpan = SPALTEN.length;
			leer.appendChild(td);
			koerper.appendChild(leer);
		}
		tab.appendChild(koerper);
		huelle.appendChild(tab);
		return huelle;
	}

	function teamordner() {
		if (!daten.teamordner || !daten.teamordner.length) { return null; }
		var box = el('div', 'hs-k-team');
		box.appendChild(el('h3', '', t('teamordner')));
		var ul = el('ul', 'hs-k-arten');
		daten.teamordner.forEach(function (o) {
			var li = el('li');
			li.appendChild(el('span', 'hs-k-art-name', o.name));
			li.appendChild(el('span', 'hs-k-art-wert', groesse(o.groesse)));
			ul.appendChild(li);
		});
		box.appendChild(ul);
		return box;
	}

	var suchfeld = null;
	function zeichnen() {
		var fokus = document.activeElement === suchfeld;
		inhalt.textContent = '';
		inhalt.appendChild(kacheln());
		if (daten.grenze) { inhalt.appendChild(el('p', 'hs-k-hinweis', t('grenze'))); }
		var leiste = el('div', 'hs-k-leiste');
		suchfeld = el('input', 'hs-k-suche');
		suchfeld.type = 'search';
		suchfeld.placeholder = t('suche');
		suchfeld.setAttribute('aria-label', t('suche'));
		suchfeld.value = filter;
		suchfeld.addEventListener('input', function () { filter = suchfeld.value; zeichnen(); });
		leiste.appendChild(suchfeld);
		leiste.appendChild(legende());
		inhalt.appendChild(leiste);
		inhalt.appendChild(tabelle());
		var team = teamordner();
		if (team) { inhalt.appendChild(team); }
		var fuss = el('p', 'hs-k-stand');
		fuss.appendChild(document.createTextNode(tn('stand', { z: new Date(daten.stand * 1000).toLocaleString(SPRACHE, { dateStyle: 'medium', timeStyle: 'short' }) }) + ' '));
		var neu = el('button', '', t('neu_laden'));
		neu.type = 'button';
		neu.addEventListener('click', laden);
		fuss.appendChild(neu);
		inhalt.appendChild(fuss);
		if (fokus) { suchfeld.focus(); suchfeld.setSelectionRange(filter.length, filter.length); }
	}

	function start() {
		wurzel = document.getElementById('heimstart-konten');
		if (!wurzel) { return; }
		wurzel.appendChild(el('h2', '', t('titel')));
		wurzel.appendChild(el('p', 'settings-hint', t('einleitung')));
		wurzel.appendChild(el('p', 'settings-hint hs-k-hinweis-team', t('hinweis')));
		inhalt = el('div', 'hs-k-inhalt');
		wurzel.appendChild(inhalt);
		laden();
	}

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
