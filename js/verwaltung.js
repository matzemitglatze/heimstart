/*
 * Verwaltungsseite „Heimstart“ (Einstellungen → Verwaltung → Heimstart, nur für Administratoren): Hier legt der
 * Administrator fest, welche Apps aus dem Nextcloud-App-Store die Konten selbst auf der Startseite laden dürfen
 * („+“ → „Neue Apps“, apps.js). Eine freigegebene App wird beim Laden für die ganze Instanz eingeschaltet, genau wie
 * unter „Apps“. Gespeichert wird die Liste als App-Einstellung heimstart/freigegebene_apps (StoreController.php, Freigabe.php).
 * Texte de, en, es, fr nach der Sprache des Kontos.
 */
(function () {
	'use strict';

	var TEXTE = {
		de: { titel: 'Neue Apps freigeben', einleitung: 'Konten können auf ihrer Startseite über „+“ → „Neue Apps“ Apps aus dem Nextcloud-App-Store laden, aber nur die, die hier freigegeben sind. Eine geladene App wird für die ganze Instanz eingeschaltet, genau wie unter „Apps“. Ohne Haken kann niemand etwas laden.',
			suche: 'Apps suchen …', suche_label: 'Apps im App-Store suchen', freigegeben: 'Freigegeben', installiert: 'installiert', lade: 'Der App-Store wird gelesen …',
			store_fehler: 'Der App-Store ließ sich nicht lesen. Hat der Server Zugang zum Internet?', store_aus: 'Der App-Store ist auf diesem Server abgeschaltet oder der Ordner für Apps ist nicht beschreibbar: Nutzer können keine Apps laden.',
			gespeichert: 'Gespeichert.', speichern_fehler: 'Das Speichern ist fehlgeschlagen.', keine: 'Keine Treffer.', mehr: '{n} weitere Treffer – bitte die Suche eingrenzen.', anzahl: '{n} freigegeben' },
		en: { titel: 'Approve new apps', einleitung: 'Accounts can load apps from the Nextcloud app store on their start page via “+” → “New apps”, but only those approved here. A loaded app is turned on for the whole instance, just like under “Apps”. Without a tick, nobody can load anything.',
			suche: 'Search apps …', suche_label: 'Search the app store', freigegeben: 'Approved', installiert: 'installed', lade: 'Reading the app store …',
			store_fehler: 'The app store could not be read. Does the server have internet access?', store_aus: 'The app store is turned off on this server or the apps folder is not writable: users cannot load apps.',
			gespeichert: 'Saved.', speichern_fehler: 'Saving failed.', keine: 'No matches.', mehr: '{n} more matches – please narrow the search.', anzahl: '{n} approved' },
		es: { titel: 'Autorizar nuevas aplicaciones', einleitung: 'Las cuentas pueden cargar aplicaciones de la tienda de Nextcloud desde su página de inicio con «+» → «Nuevas apps», pero solo las autorizadas aquí. Una aplicación cargada se activa para toda la instancia, igual que en «Aplicaciones». Sin marca, nadie puede cargar nada.',
			suche: 'Buscar aplicaciones …', suche_label: 'Buscar en la tienda de aplicaciones', freigegeben: 'Autorizada', installiert: 'instalada', lade: 'Leyendo la tienda de aplicaciones …',
			store_fehler: 'No se pudo leer la tienda de aplicaciones. ¿Tiene el servidor acceso a internet?', store_aus: 'La tienda de aplicaciones está desactivada en este servidor o la carpeta de aplicaciones no se puede escribir: los usuarios no pueden cargar aplicaciones.',
			gespeichert: 'Guardado.', speichern_fehler: 'No se pudo guardar.', keine: 'Sin resultados.', mehr: '{n} resultados más: acota la búsqueda.', anzahl: '{n} autorizadas' },
		fr: { titel: 'Autoriser de nouvelles applications', einleitung: "Les comptes peuvent charger des applications de la boutique Nextcloud depuis leur page d'accueil avec « + » → « Nouvelles apps », mais seulement celles autorisées ici. Une application chargée est activée pour toute l'instance, comme sous « Applications ». Sans case cochée, personne ne peut rien charger.",
			suche: 'Rechercher des applications …', suche_label: 'Rechercher dans la boutique', freigegeben: 'Autorisée', installiert: 'installée', lade: 'Lecture de la boutique …',
			store_fehler: "La boutique n'a pas pu être lue. Le serveur a-t-il accès à internet ?", store_aus: "La boutique d'applications est désactivée sur ce serveur ou le dossier des applications n'est pas accessible en écriture : les utilisateurs ne peuvent pas charger d'applications.",
			gespeichert: 'Enregistré.', speichern_fehler: "L'enregistrement a échoué.", keine: 'Aucun résultat.', mehr: '{n} autres résultats : précisez la recherche.', anzahl: '{n} autorisées' }
	};
	function t(k) {
		var tabelle = TEXTE[String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase()] || TEXTE.de;
		return tabelle[k];
	}
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) { e.className = cls; }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	var HOCH = 60;   // so viele Zeilen zeigt die Liste auf einmal (der Store hat rund tausend Apps)
	var wurzel, liste, status, zaehler, suchfeld, apps = [], frei = {}, speicherUhr = null;

	function kopf() {
		var token = (window.OC && OC.requestToken) || document.head.getAttribute('data-requesttoken') || '';
		return { 'OCS-APIRequest': 'true', 'requesttoken': token, 'Accept': 'application/json', 'Content-Type': 'application/json' };
	}
	function adresse(pfad) { return ((window.OC && OC.webroot) || '') + pfad; }

	function meldung(text, fehler) {
		status.textContent = text;
		status.className = 'hs-verw-status' + (fehler ? ' hs-verw-fehler' : '');
	}

	function speichern() {
		clearTimeout(speicherUhr);
		speicherUhr = setTimeout(function () {
			var ids = Object.keys(frei).filter(function (k) { return frei[k]; });
			fetch(adresse('/apps/heimstart/store/freigabe'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ apps: ids.join(',') }) })
				.then(function (r) { if (!r.ok) { throw new Error('HTTP ' + r.status); } meldung(t('gespeichert')); })
				.catch(function () { meldung(t('speichern_fehler'), true); });
		}, 250);
	}

	function zeichnen() {
		var q = suchfeld.value.trim().toLowerCase();
		var treffer = apps.filter(function (a) {
			return !q || a.id.indexOf(q) >= 0 || a.name.toLowerCase().indexOf(q) >= 0 || (a.summary || '').toLowerCase().indexOf(q) >= 0;
		});
		// Freigegebene zuerst, dann die besten Treffer (genau, Anfang, irgendwo), dann nach Name (die Liste kommt schon sortiert)
		function rang(a) {
			var n = a.name.toLowerCase();
			if (!q) { return 3; }
			if (a.id === q || n === q) { return 0; }
			if (n.indexOf(q) === 0 || a.id.indexOf(q) === 0) { return 1; }
			return n.indexOf(q) >= 0 || a.id.indexOf(q) >= 0 ? 2 : 3;
		}
		treffer.sort(function (a, b) { return ((frei[b.id] ? 1 : 0) - (frei[a.id] ? 1 : 0)) || (rang(a) - rang(b)); });
		liste.textContent = '';
		if (!treffer.length) { liste.appendChild(el('li', 'hs-verw-leer', t('keine'))); }
		treffer.slice(0, HOCH).forEach(function (a) {
			var zeile = el('li', 'hs-verw-zeile');
			var label = el('label', 'hs-verw-label');
			var box = el('input');
			box.type = 'checkbox';
			box.checked = !!frei[a.id];
			box.addEventListener('change', function () { frei[a.id] = box.checked; zaehlen(); speichern(); });
			label.appendChild(box);
			var text = el('span', 'hs-verw-text');
			var name = el('span', 'hs-verw-name', a.name);
			if (a.installiert) { name.appendChild(el('span', 'hs-verw-marke', t('installiert'))); }
			text.appendChild(name);
			if (a.summary) { text.appendChild(el('span', 'hs-verw-info', a.summary)); }
			label.appendChild(text);
			zeile.appendChild(label);
			liste.appendChild(zeile);
		});
		if (treffer.length > HOCH) { liste.appendChild(el('li', 'hs-verw-leer', t('mehr').replace('{n}', String(treffer.length - HOCH)))); }
	}
	function zaehlen() {
		var n = Object.keys(frei).filter(function (k) { return frei[k]; }).length;
		zaehler.textContent = t('anzahl').replace('{n}', String(n));
	}

	function laden() {
		fetch(adresse('/apps/heimstart/store/alle'), { credentials: 'same-origin', headers: kopf() })
			.then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
			.then(function (x) {
				(x.d.freigegeben || []).forEach(function (id) { frei[id] = true; });
				if (!x.ok) { throw new Error('store'); }
				apps = x.d.apps || [];
				// Freigegebene Kennungen, die der Store (für diese Version) nicht kennt, bleiben in der Liste sichtbar
				var bekannt = {};
				apps.forEach(function (a) { bekannt[a.id] = true; });
				Object.keys(frei).forEach(function (id) { if (!bekannt[id]) { apps.push({ id: id, name: id, summary: '', installiert: false }); } });
				if (x.d.storeErlaubt === false) { meldung(t('store_aus'), true); } else { meldung(''); }
				zaehlen();
				zeichnen();
			})
			.catch(function () { meldung(t('store_fehler'), true); zaehlen(); zeichnen(); });
	}

	function start() {
		wurzel = document.getElementById('heimstart-verwaltung');
		if (!wurzel) { return; }
		wurzel.appendChild(el('h2', '', 'Heimstart – ' + t('titel')));
		wurzel.appendChild(el('p', 'settings-hint', t('einleitung')));
		var kopfzeile = el('div', 'hs-verw-kopf');
		suchfeld = el('input', 'hs-verw-suche');
		suchfeld.type = 'search';
		suchfeld.placeholder = t('suche');
		suchfeld.setAttribute('aria-label', t('suche_label'));
		suchfeld.addEventListener('input', zeichnen);
		zaehler = el('span', 'hs-verw-zaehler');
		kopfzeile.appendChild(suchfeld);
		kopfzeile.appendChild(zaehler);
		wurzel.appendChild(kopfzeile);
		status = el('p', 'hs-verw-status', t('lade'));
		status.setAttribute('role', 'status');
		wurzel.appendChild(status);
		liste = el('ul', 'hs-verw-liste');
		wurzel.appendChild(liste);
		laden();
	}

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
