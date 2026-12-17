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
		de: { titel: 'Neue Apps freigeben', einleitung: 'Konten sehen und laden auf ihrer Startseite („+“ → „Neue Apps“) ausschließlich die Apps, die hier einen Haken haben. Den App-Store von Nextcloud sehen sie nicht. Eine geladene App wird für die ganze Instanz eingeschaltet, genau wie unter „Apps“. Apps, die schon installiert sind, stehen allen Konten zur Verfügung und brauchen keinen Haken.',
			frei_titel: 'Freigegeben', frei_leer: 'Noch nichts freigegeben: Konten sehen unter „Neue Apps“ nichts.', such_titel: 'Weitere Apps suchen und freigeben', bereits: 'Bereits installiert, für alle Konten da', wartet: 'noch nicht installiert',
			suche: 'Apps suchen …', suche_label: 'Apps im App-Store suchen', freigegeben: 'Freigegeben', installiert: 'installiert', lade: 'Der App-Store wird gelesen …',
			store_fehler: 'Der App-Store ließ sich nicht lesen. Hat der Server Zugang zum Internet?', store_aus: 'Der App-Store ist auf diesem Server abgeschaltet oder der Ordner für Apps ist nicht beschreibbar: Nutzer können keine Apps laden.',
			chat_titel: 'KI-Chat in der Kopfleiste', chat_einleitung: 'Das Symbol in der Kopfleiste (statt der Glocke) öffnet ein Fenster mit dem Assistenten. Es erscheint, sobald hier Adresse und Token stehen. Jedes Gespräch ist eine eigene Sitzung beim Assistenten; ältere Gespräche löscht der Server selbst.', chat_url: 'Adresse des Assistenten', chat_token: 'Zugangs-Token (Gateway)', chat_token_gesetzt: 'gesetzt, leer lassen zum Behalten', chat_tage_aktiv: 'Gespräche löschen nach … Tagen ohne neue Nachricht', chat_tage_archiv: 'Archivierte Gespräche löschen nach … Tagen', chat_null: '0 = nie', chat_speichern: 'Speichern', chat_pruefen: 'Verbindung prüfen', ergebnis_ok: 'Verbindung steht.', ergebnis_token: 'Der Assistent lehnt das Token ab.', ergebnis_schnittstelle_aus: 'Erreichbar, aber die Schnittstelle /v1 ist beim Assistenten nicht eingeschaltet (gateway.http.endpoints.chatCompletions).', ergebnis_nicht_erreichbar: 'Nicht erreichbar. Stimmen Adresse und Netz?', ergebnis_fehler: 'Unerwartete Antwort des Assistenten.', adresse_falsch: 'Die Adresse muss mit http:// oder https:// beginnen.', gespeichert: 'Gespeichert.', speichern_fehler: 'Das Speichern ist fehlgeschlagen.', keine: 'Keine Treffer.', mehr: '{n} weitere Treffer – bitte die Suche eingrenzen.', anzahl: '{n} freigegeben' },
		en: { titel: 'Approve new apps', einleitung: 'Accounts see and load only the apps ticked here, on their start page (“+” → “New apps”). They do not see the Nextcloud app store. A loaded app is turned on for the whole instance, just like under “Apps”. Apps that are already installed are available to all accounts and need no tick.',
			frei_titel: 'Approved', frei_leer: 'Nothing approved yet: accounts see nothing under “New apps”.', such_titel: 'Search and approve more apps', bereits: 'Already installed, available to all accounts', wartet: 'not installed yet',
			suche: 'Search apps …', suche_label: 'Search the app store', freigegeben: 'Approved', installiert: 'installed', lade: 'Reading the app store …',
			store_fehler: 'The app store could not be read. Does the server have internet access?', store_aus: 'The app store is turned off on this server or the apps folder is not writable: users cannot load apps.',
			chat_titel: 'AI chat in the header', chat_einleitung: 'The icon in the header (instead of the bell) opens a panel with the assistant. It appears once address and token are set here. Each conversation is its own session with the assistant; the server deletes older conversations by itself.', chat_url: 'Address of the assistant', chat_token: 'Access token (gateway)', chat_token_gesetzt: 'set, leave empty to keep it', chat_tage_aktiv: 'Delete conversations after … days without a new message', chat_tage_archiv: 'Delete archived conversations after … days', chat_null: '0 = never', chat_speichern: 'Save', chat_pruefen: 'Test connection', ergebnis_ok: 'Connection works.', ergebnis_token: 'The assistant rejects the token.', ergebnis_schnittstelle_aus: 'Reachable, but the /v1 interface is not turned on at the assistant (gateway.http.endpoints.chatCompletions).', ergebnis_nicht_erreichbar: 'Not reachable. Are address and network correct?', ergebnis_fehler: 'Unexpected reply from the assistant.', adresse_falsch: 'The address must start with http:// or https://.', gespeichert: 'Saved.', speichern_fehler: 'Saving failed.', keine: 'No matches.', mehr: '{n} more matches – please narrow the search.', anzahl: '{n} approved' },
		es: { titel: 'Autorizar nuevas aplicaciones', einleitung: 'Las cuentas ven y cargan en su página de inicio («+» → «Nuevas apps») solo las aplicaciones marcadas aquí. No ven la tienda de Nextcloud. Una aplicación cargada se activa para toda la instancia, igual que en «Aplicaciones». Las aplicaciones ya instaladas están disponibles para todas las cuentas y no necesitan marca.',
			frei_titel: 'Autorizadas', frei_leer: 'Aún no hay nada autorizado: las cuentas no ven nada en «Nuevas apps».', such_titel: 'Buscar y autorizar más aplicaciones', bereits: 'Ya instalada, disponible para todas las cuentas', wartet: 'aún sin instalar',
			suche: 'Buscar aplicaciones …', suche_label: 'Buscar en la tienda de aplicaciones', freigegeben: 'Autorizada', installiert: 'instalada', lade: 'Leyendo la tienda de aplicaciones …',
			store_fehler: 'No se pudo leer la tienda de aplicaciones. ¿Tiene el servidor acceso a internet?', store_aus: 'La tienda de aplicaciones está desactivada en este servidor o la carpeta de aplicaciones no se puede escribir: los usuarios no pueden cargar aplicaciones.',
			chat_titel: 'Chat de IA en la barra superior', chat_einleitung: 'El icono de la barra superior (en lugar de la campana) abre un panel con el asistente. Aparece en cuanto aquí hay dirección y token. Cada conversación es una sesión propia con el asistente; el servidor elimina las antiguas por sí mismo.', chat_url: 'Dirección del asistente', chat_token: 'Token de acceso (gateway)', chat_token_gesetzt: 'establecido, déjalo vacío para conservarlo', chat_tage_aktiv: 'Eliminar conversaciones tras … días sin mensajes nuevos', chat_tage_archiv: 'Eliminar conversaciones archivadas tras … días', chat_null: '0 = nunca', chat_speichern: 'Guardar', chat_pruefen: 'Probar conexión', ergebnis_ok: 'La conexión funciona.', ergebnis_token: 'El asistente rechaza el token.', ergebnis_schnittstelle_aus: 'Accesible, pero la interfaz /v1 no está activada en el asistente (gateway.http.endpoints.chatCompletions).', ergebnis_nicht_erreichbar: 'No accesible. ¿Son correctas la dirección y la red?', ergebnis_fehler: 'Respuesta inesperada del asistente.', adresse_falsch: 'La dirección debe empezar por http:// o https://.', gespeichert: 'Guardado.', speichern_fehler: 'No se pudo guardar.', keine: 'Sin resultados.', mehr: '{n} resultados más: acota la búsqueda.', anzahl: '{n} autorizadas' },
		fr: { titel: 'Autoriser de nouvelles applications', einleitung: "Les comptes voient et chargent sur leur page d'accueil (« + » → « Nouvelles apps ») uniquement les applications cochées ici. Ils ne voient pas la boutique Nextcloud. Une application chargée est activée pour toute l'instance, comme sous « Applications ». Les applications déjà installées sont disponibles pour tous les comptes et n'ont pas besoin d'être cochées.",
			frei_titel: 'Autorisées', frei_leer: "Rien d'autorisé pour l'instant : les comptes ne voient rien sous « Nouvelles apps ».", such_titel: "Rechercher et autoriser d'autres applications", bereits: 'Déjà installée, disponible pour tous les comptes', wartet: 'pas encore installée',
			suche: 'Rechercher des applications …', suche_label: 'Rechercher dans la boutique', freigegeben: 'Autorisée', installiert: 'installée', lade: 'Lecture de la boutique …',
			store_fehler: "La boutique n'a pas pu être lue. Le serveur a-t-il accès à internet ?", store_aus: "La boutique d'applications est désactivée sur ce serveur ou le dossier des applications n'est pas accessible en écriture : les utilisateurs ne peuvent pas charger d'applications.",
			chat_titel: 'Chat IA dans la barre du haut', chat_einleitung: "L'icône de la barre du haut (à la place de la cloche) ouvre un panneau avec l'assistant. Elle apparaît dès que l'adresse et le jeton sont renseignés ici. Chaque conversation est une session distincte chez l'assistant ; le serveur supprime lui-même les plus anciennes.", chat_url: "Adresse de l'assistant", chat_token: "Jeton d'accès (passerelle)", chat_token_gesetzt: 'défini, laisser vide pour le conserver', chat_tage_aktiv: 'Supprimer les conversations après … jours sans nouveau message', chat_tage_archiv: 'Supprimer les conversations archivées après … jours', chat_null: '0 = jamais', chat_speichern: 'Enregistrer', chat_pruefen: 'Tester la connexion', ergebnis_ok: 'La connexion fonctionne.', ergebnis_token: "L'assistant refuse le jeton.", ergebnis_schnittstelle_aus: "Joignable, mais l'interface /v1 n'est pas activée chez l'assistant (gateway.http.endpoints.chatCompletions).", ergebnis_nicht_erreichbar: "Injoignable. L'adresse et le réseau sont-ils corrects ?", ergebnis_fehler: "Réponse inattendue de l'assistant.", adresse_falsch: "L'adresse doit commencer par http:// ou https://.", gespeichert: 'Enregistré.', speichern_fehler: "L'enregistrement a échoué.", keine: 'Aucun résultat.', mehr: '{n} autres résultats : précisez la recherche.', anzahl: '{n} autorisées' }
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

	var HOCH = 60;   // so viele Suchtreffer zeigt die Liste auf einmal (der Store hat rund tausend Apps)
	var wurzel, freiListe, liste, status, zaehler, suchfeld, apps = [], frei = {}, speicherUhr = null;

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

	// Eine Zeile: mit Haken (freigeben oder zurücknehmen) oder, bei schon installierten Apps, ohne Haken mit Hinweis
	function zeile(a, mitHaken) {
		var z = el('li', 'hs-verw-zeile');
		var label = el(mitHaken ? 'label' : 'div', 'hs-verw-label');
		if (mitHaken) {
			var box = el('input');
			box.type = 'checkbox';
			box.checked = !!frei[a.id];
			box.addEventListener('change', function () { frei[a.id] = box.checked; zaehlen(); speichern(); zeichnen(); });
			label.appendChild(box);
		} else {
			label.appendChild(el('span', 'hs-verw-haken', '✓'));
		}
		var text = el('span', 'hs-verw-text');
		var name = el('span', 'hs-verw-name', a.name);
		if (a.installiert) { name.appendChild(el('span', 'hs-verw-marke', mitHaken ? t('installiert') : t('bereits'))); }
		else if (frei[a.id]) { name.appendChild(el('span', 'hs-verw-marke hs-verw-wartet', t('wartet'))); }
		text.appendChild(name);
		if (a.summary) { text.appendChild(el('span', 'hs-verw-info', a.summary)); }
		label.appendChild(text);
		z.appendChild(label);
		return z;
	}

	function zeichnen() {
		var q = suchfeld.value.trim().toLowerCase();
		// 1. Freigegebene stehen immer oben, auch ohne Suche
		freiListe.textContent = '';
		var freigegeben = apps.filter(function (a) { return frei[a.id]; });
		if (!freigegeben.length) { freiListe.appendChild(el('li', 'hs-verw-leer', t('frei_leer'))); }
		freigegeben.forEach(function (a) { freiListe.appendChild(zeile(a, true)); });
		// 2. Alle anderen: Suche, die besten Treffer zuerst (genau, Anfang, irgendwo), dann nach Name (die Liste kommt schon sortiert)
		function rang(a) {
			var n = a.name.toLowerCase();
			if (!q) { return 3; }
			if (a.id === q || n === q) { return 0; }
			if (n.indexOf(q) === 0 || a.id.indexOf(q) === 0) { return 1; }
			return n.indexOf(q) >= 0 || a.id.indexOf(q) >= 0 ? 2 : 3;
		}
		var treffer = apps.filter(function (a) {
			return !frei[a.id] && (!q || a.id.indexOf(q) >= 0 || a.name.toLowerCase().indexOf(q) >= 0 || (a.summary || '').toLowerCase().indexOf(q) >= 0);
		});
		treffer.sort(function (a, b) { return ((a.installiert ? 1 : 0) - (b.installiert ? 1 : 0)) || (rang(a) - rang(b)); });
		liste.textContent = '';
		if (!treffer.length) { liste.appendChild(el('li', 'hs-verw-leer', t('keine'))); }
		treffer.slice(0, HOCH).forEach(function (a) { liste.appendChild(zeile(a, !a.installiert)); });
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

	// ---------- KI-Chat: Adresse und Token des Assistenten, Aufbewahrung ----------
	function chatBereich() {
		var box = el('div', 'hs-verw-chat');
		box.appendChild(el('h2', 'hs-verw-abstand2', 'Heimstart – ' + t('chat_titel')));
		box.appendChild(el('p', 'settings-hint', t('chat_einleitung')));
		function feld(beschriftung, typ, platzhalter) {
			var z = el('label', 'hs-verw-feld');
			z.appendChild(el('span', 'hs-verw-feldname', beschriftung));
			var i = el('input');
			i.type = typ;
			if (platzhalter) { i.placeholder = platzhalter; }
			z.appendChild(i);
			box.appendChild(z);
			return i;
		}
		var url = feld(t('chat_url'), 'url', 'http://assistent:18789');
		var tok = feld(t('chat_token'), 'password', '');
		tok.autocomplete = 'new-password';
		var aktiv = feld(t('chat_tage_aktiv') + ' (' + t('chat_null') + ')', 'number');
		var archiv = feld(t('chat_tage_archiv') + ' (' + t('chat_null') + ')', 'number');
		aktiv.min = archiv.min = '0'; aktiv.max = archiv.max = '3650';
		var zeile = el('div', 'hs-verw-knoepfe');
		var speichernKnopf = el('button', 'primary', t('chat_speichern'));
		speichernKnopf.type = 'button';
		var pruefKnopf = el('button', '', t('chat_pruefen'));
		pruefKnopf.type = 'button';
		var ausgabe = el('span', 'hs-verw-ausgabe');
		ausgabe.setAttribute('role', 'status');
		zeile.appendChild(speichernKnopf); zeile.appendChild(pruefKnopf); zeile.appendChild(ausgabe);
		box.appendChild(zeile);
		wurzel.appendChild(box);

		function ausgeben(text, fehler) { ausgabe.textContent = text; ausgabe.className = 'hs-verw-ausgabe' + (fehler ? ' hs-verw-fehler' : ''); }
		fetch(adresse('/apps/heimstart/chat/einstellungen'), { credentials: 'same-origin', headers: kopf() })
			.then(function (r) { return r.json(); })
			.then(function (d) {
				url.value = d.url || '';
				tok.placeholder = d.tokenGesetzt ? t('chat_token_gesetzt') : '';
				aktiv.value = d.tageAktiv; archiv.value = d.tageArchiv;
			}).catch(function () { ausgeben(t('speichern_fehler'), true); });
		speichernKnopf.addEventListener('click', function () {
			fetch(adresse('/apps/heimstart/chat/einstellungen'), { method: 'POST', credentials: 'same-origin', headers: kopf(),
				body: JSON.stringify({ url: url.value, token: tok.value, tageAktiv: parseInt(aktiv.value, 10) || 0, tageArchiv: parseInt(archiv.value, 10) || 0 }) })
				.then(function (r) { if (r.status === 400) { throw new Error('adresse'); } if (!r.ok) { throw new Error('http'); } ausgeben(t('gespeichert')); if (tok.value) { tok.value = ''; tok.placeholder = t('chat_token_gesetzt'); } })
				.catch(function (e) { ausgeben(e && e.message === 'adresse' ? t('adresse_falsch') : t('speichern_fehler'), true); });
		});
		pruefKnopf.addEventListener('click', function () {
			ausgeben('…');
			fetch(adresse('/apps/heimstart/chat/pruefen'), { method: 'POST', credentials: 'same-origin', headers: kopf(), body: JSON.stringify({ url: url.value, token: tok.value }) })
				.then(function (r) { return r.json(); })
				.then(function (d) { ausgeben(t('ergebnis_' + d.ergebnis) || t('ergebnis_fehler'), d.ergebnis !== 'ok'); })
				.catch(function () { ausgeben(t('ergebnis_fehler'), true); });
		});
	}


	function start() {
		wurzel = document.getElementById('heimstart-verwaltung');
		if (!wurzel) { return; }
		wurzel.appendChild(el('h2', '', 'Heimstart – ' + t('titel')));
		wurzel.appendChild(el('p', 'settings-hint', t('einleitung')));
		status = el('p', 'hs-verw-status', t('lade'));
		status.setAttribute('role', 'status');
		wurzel.appendChild(status);
		var kopfFrei = el('div', 'hs-verw-kopf');
		kopfFrei.appendChild(el('h3', 'hs-verw-abschnitt', t('frei_titel')));
		zaehler = el('span', 'hs-verw-zaehler');
		kopfFrei.appendChild(zaehler);
		wurzel.appendChild(kopfFrei);
		freiListe = el('ul', 'hs-verw-liste');
		wurzel.appendChild(freiListe);
		wurzel.appendChild(el('h3', 'hs-verw-abschnitt hs-verw-abstand', t('such_titel')));
		var kopfSuche = el('div', 'hs-verw-kopf');
		suchfeld = el('input', 'hs-verw-suche');
		suchfeld.type = 'search';
		suchfeld.placeholder = t('suche');
		suchfeld.setAttribute('aria-label', t('suche_label'));
		suchfeld.addEventListener('input', zeichnen);
		kopfSuche.appendChild(suchfeld);
		wurzel.appendChild(kopfSuche);
		liste = el('ul', 'hs-verw-liste');
		wurzel.appendChild(liste);
		chatBereich();
		laden();
	}

	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
