# heimstart – ruhige Startseite für Nextcloud

*A calm start page for Nextcloud: greeting, a chat bar to your assistant (Talk) and the apps as colourful
icons that behave like apps on an iPhone (wiggle mode, folders, zoom when opening). Apps from the Nextcloud app store
can be installed from the page, but only those the administrator has approved. Texts in German, English, Spanish
and French. Licence: AGPL-3.0.*

Kleine Nextcloud-App für das **Dashboard**, im Stil von [somethingwithai.net](https://www.somethingwithai.net/):
große, dünne Begrüßung, darunter in Graublau „Was kann … für dich tun?“, in der Mitte eine **Chat-Leiste zum
Assistenten**, darunter die **Apps** (Dateien, Talk, Kalender …) als bunte Symbole, die sich wie Apps auf dem iPhone verhalten.
Außerdem bringt sie die Schrift **Quicksand** mit (OFL), die ein eigenes Theme für ganz Nextcloud nutzen kann.

| Datei | Aufgabe |
| :-- | :-- |
| `appinfo/info.xml` | App-Beschreibung (Nextcloud 34 bis 40), Verwaltungsseite |
| `lib/Listeners/BeforeTemplateRenderedListener.php` | hängt Skripte und Stile **nur** auf der Dashboard-Seite ein und gibt Konto, Name des Assistenten, die Einrichtung des Kontos und die freigegebenen Apps weiter |
| `js/apps.js`, `css/apps.css` | Aufbau der Startseite: bunte App-Symbole aus der Navigation (Initial State `core/apps`), Bearbeitungsmodus, Gruppen, Menü, Fenster „Hinzufügen“ mit „Neue Apps“. Die Reihenfolge der echten Apps landet in der Nutzer-Einstellung `core/apporder` |
| `appinfo/routes.php`, `lib/Controller/LayoutController.php` | `POST /apps/heimstart/layout`: speichert je Konto die Einrichtung der Startseite (Nutzer-Einstellung `heimstart/layout`, JSON); die Standard-Schnittstelle der Nextcloud nimmt für fremde Apps nichts an (HTTP 400) |
| `lib/Controller/StoreController.php`, `lib/Service/Freigabe.php`, `lib/Service/Symbole.php` | Neue Apps laden: Liste der freigegebenen Apps, Installieren (nur freigegebene), Symbole aus dem Release-Archiv, Freigaben pflegen (nur Administrator) |
| `lib/Settings/`, `templates/verwaltung.php`, `js/verwaltung.js`, `css/verwaltung.css` | Verwaltungsseite „Heimstart“: der Administrator gibt Apps aus dem App-Store zum Laden frei |
| `js/kichat.js`, `css/kichat.css` | Chat-Leiste: Fenster in das Talk-Einzelgespräch mit dem Konto des Assistenten. Erscheint nur, wenn es das Gespräch gibt |
| `fonts/` | Quicksand als variable Schrift (Gewicht 300–700, Latein und Latein erweitert), Lizenz [OFL](fonts/OFL.txt) |
| `img/intro.svg`, `img/intro-dunkel.svg` | Logo-Intro auf der Ladefläche (hell und dunkel): die Linien des Logos zeichnen sich gleichzeitig, das Logo pulsiert und blendet nach 2,2 s aus |
| `img/app-dunkel.svg` | Symbol des Abschnitts „Heimstart“ in den Verwaltungs-Einstellungen |

## Verhalten wie auf dem iPhone (seit 0.7.0, 17.12.2026)

- **Antippen** öffnet die App mit Zoom aus dem Symbol bis zum Vollbild (die Startseite rückt dabei heran und blendet aus).
  Mit Strg, Befehl, Umschalt oder mittlerer Maustaste bleibt es ein gewöhnlicher Link (neuer Tab). **Drücken** dunkelt das Symbol
  ab und drückt es ein, beim Loslassen federt es zurück.
- **Halten** (Finger, rund 0,45 s) oder **rechte Maustaste** öffnet ein Menü über unscharfem Hintergrund, das Symbol steht
  gehoben darüber: *Startseite bearbeiten* und *Entfernen* (bei einer Gruppe *Gruppe umbenennen* und *Gruppe auflösen*).
  Zieht der Finger danach weiter, hebt sich das Symbol und der Bearbeitungsmodus beginnt.
- **Bearbeitungsmodus:** Alle Symbole wackeln (jedes mit eigener Phase), an der Ecke sitzt ein „−“, oben links „+“ (Fenster
  „Hinzufügen“) und oben rechts „Fertig“. Beenden mit „Fertig“, Esc oder Tippen auf freie Fläche. Das Ziehen eines Symbols
  schaltet den Modus ebenfalls ein, auf dem Handy zieht man im Modus sofort ohne Halten. Wer die Bewegung nicht mag
  (`prefers-reduced-motion`), bekommt kein Wackeln, nur die „−“.
- **Umsortieren:** Die anderen Symbole gleiten mit einer echten Federbewegung zur Seite (gedämpfte Schwingung als CSS-Kurve
  `linear(…)`, auf alten Browsern eine weiche Kurve). Umsortiert wird erst, wenn das gezogene Symbol kurz (0,14 s) über einem
  anderen verweilt, im Vorbeiziehen ändert sich nichts. Ein Mülleimer unten (nur beim Ziehen) blendet das Symbol aus; Alt + Pfeiltaste
  verschiebt mit der Tastatur.
- **Gruppen:** Ein Symbol auf die Mitte eines anderen ziehen und 0,45 s halten: Hinter dem Ziel wächst ein milchiges Feld, beide
  Symbole schrumpfen hinein. Beim Loslassen entsteht der Ordner (bis zu neun Mini-Symbole in 3 × 3) und öffnet sich mit markiertem
  Namen. Ein Klick öffnet jede Gruppe: das Glas wächst aus dem Ordner, die Symbole fliegen von ihren Mini-Plätzen heraus, beim
  Schließen zurück. Innen lässt sich umsortieren; wird ein Symbol aus dem Fenster gezogen, schließt es sich und das Symbol
  wird auf der Startseite weitergezogen. Mit weniger als zwei Symbolen löst sich die Gruppe auf. Standard: „Office“ mit der
  Office-App und den Verknüpfungen für neue Dokumente.
- **Ausgeblendet** ist nicht deinstalliert: Tabellen, Aktivität, Fotos und Musik sind von Anfang an ausgeblendet. Das „+“
  hinter den Symbolen (im Bearbeitungsmodus oben links) öffnet ein Fenster mit allem Ausgeblendeten und mit Verknüpfungen für neue
  Dokumente: **Text** (Word), **Tabelle** (Excel), **Präsentation** (PowerPoint) über Euro-Office
  (`/apps/eurooffice/new?name=…&dir=/` legt die Datei an und öffnet den Editor) und **Whiteboard** (eine leere
  `.whiteboard`-Datei per WebDAV, geöffnet in der Dateien-App). Sie erscheinen nur, wenn die jeweilige App aktiv ist
  (Startdaten `heimstart/moeglichkeiten`). Neue Dateien heißen „Neues Dokument 2026-12-16 11.30.05.docx“ (Stempel gegen
  gleiche Namen) und liegen im Hauptordner.
- Gespeichert wird je Konto die Reihenfolge (`reihe`: App-Kennung, `x:<Art>`, `g:<Nr>`), die ausgeblendeten Apps und die Gruppen;
  die Reihenfolge der echten Apps zusätzlich in `core/apporder` (gilt dann auch im App-Menü oben). Zurücksetzen:
  `occ user:setting <konto> heimstart layout --delete`.

## Neue Apps laden, vom Administrator freigegeben (seit 0.7.0)

Im Fenster „Hinzufügen“ gibt es den Reiter **Neue Apps** (nur sichtbar, wenn der Administrator mindestens eine noch nicht
installierte App freigegeben hat; Administratoren sehen ihn immer, mit Link zur Verwaltungsseite). Dort steht je freigegebener App
Name und Kurzbeschreibung aus dem Nextcloud-App-Store und ein Knopf **Laden**. Danach erscheint auf der Startseite sofort ein
abgedunkeltes Symbol mit drehendem Ring; ist die App installiert, springt es auf und wird zur App.

- **Freigabe:** *Einstellungen → Verwaltung → Heimstart* listet alle Apps des Stores (Suche, Haken). Ohne Haken kann niemand etwas laden.
  Dasselbe per Befehl: `occ config:app:set heimstart freigegebene_apps --value "notes,deck"` (App-Kennungen, durch Komma getrennt).
- **Was passiert beim Laden:** Der Server lädt die App wie die Seite „Apps“ der Nextcloud herunter (`OC\Installer`, Prüfung der Signatur gegen die
  Wurzelzertifikate der Nextcloud), richtet sie ein und schaltet sie **für die ganze Instanz** ein, nicht nur für das ladende Konto. Auf den
  anderen Konten erscheint sie wie jede später installierte App hinten in der Reihe (und lässt sich mit „−“ ausblenden).
- **Absicherung:** Der Server prüft bei jedem Laden selbst, ob die App freigegeben ist (HTTP 403 sonst), nimmt nur Kennungen aus
  Kleinbuchstaben, Ziffern, `_` und `-`, braucht das Anfrage-Token (CSRF), lässt je Konto höchstens 10 Versuche in 15 Minuten zu (429),
  sperrt parallele Installationen derselben App (409) und schreibt jede Installation mit Konto ins Protokoll der Nextcloud.
  Eine App, die nur für bestimmte Gruppen eingeschaltet ist, wird nicht angefasst (die Gruppenbeschränkung bleibt).
  Die Verwaltungs-Aufrufe (`/store/alle`, `/store/freigabe`) verlangen ein Administrator-Konto.
- **Voraussetzung:** App-Store nicht abgeschaltet (`appstoreenabled`) und ein beschreibbarer App-Ordner (`custom_apps`); sonst bleibt der
  Reiter leer.
- **Symbole vor der Installation (0.7.1):** Die Liste des App-Stores hat kein Symbolfeld (geprüft an allen 1005 Apps), auch die App-Verwaltung der Nextcloud
  zeigt dort nur Bildschirmfotos. Das Symbol steckt aber im Release-Archiv jeder App (`appinfo/info.xml` verweist in `<navigations><navigation><icon>` auf eine Datei
  in `img/`). `lib/Service/Symbole.php` lädt das Archiv einer **freigegebenen** App einmal, liest nur diese eine SVG-Datei heraus (das Archiv wird nicht entpackt,
  höchstens 40 MB, Adresse nur aus dem Store, lokale Ziele sperrt die Nextcloud) und merkt sie im App-Datenordner (`heimstart/icons`, je App und Version).
  Ausgeliefert wird sie über `GET /apps/heimstart/store/icon/<app>` (nur freigegebene Apps, sonst 404) mit Skript-Sperre; Dateien mit Skripten, Ereignisattributen oder
  eingebetteten Objekten werden verworfen. Das erste Mal dauert es ein paar Sekunden (Notes: 3,5 s, Deck: 4,3 s, Home: 0,9 s gemessen), bis dahin und wenn die App kein
  lesbares Symbol hat, steht der Anfangsbuchstabe auf dem Farbverlauf. Nach der Installation kommt das Symbol aus der Navigation der Nextcloud wie bei jeder App.
- Gemessen am 17.12.2026 (Testmandant, Nextcloud 35.0.3): Notes laden rund 14 s beim ersten Mal, 3 s mit bereits heruntergeladenem Archiv.

## Einrichten

```bash
# Ordner als custom_apps/heimstart in die Nextcloud kopieren, dann:
occ app:enable heimstart
# Mit wem die Chat-Leiste spricht (Talk-Einzelgespräch) und wie er heißt (Vorgabe: assistent / Assistent)
occ config:app:set heimstart assistent_konto --value assistent
occ config:app:set heimstart assistent_name --value "Assistent"
# Welche Apps aus dem App-Store die Konten selbst laden dürfen (leer = keine; oder auf der Verwaltungsseite „Heimstart“ ankreuzen)
occ config:app:set heimstart freigegebene_apps --value "notes,deck"
```

Heißt der Assistent nur „Assistent“, „Assistant“ oder „Asistente“, nimmt die Leiste Sätze mit Artikel
(„Was kann der Assistent für dich tun?“); ein echter Name bleibt („Was kann Max für dich tun?“).

**Nach jeder Änderung an JS/CSS die `<version>` in `appinfo/info.xml` erhöhen**: Nextcloud hängt sie an die
Adressen der Dateien, sonst lädt der Browser die alte Fassung (danach `occ upgrade`).

**Die ID `heimstart` nicht ändern** (oder nur in eine, die es im App Store nicht gibt): Eine fremde App mit
gleicher ID im Store würde diese beim `occ upgrade` ersetzen.

Beim Laden deckt eine Fläche in der Hintergrundfarbe die Seite ab (`apps.css`, `body::before`). Zuerst läuft darauf
das Logo-Intro (2,2 s), danach erscheinen drei Ladepunkte, bis Schrift, Symbole, Begrüßung und Chat-Leiste da sind;
`apps.js` zeigt die Startseite frühestens nach dem Intro. Ohne Skript geht die Fläche nach 8 s von selbst weg.

Fällt ein Skript aus, sieht man nach 2,5 Sekunden das normale Dashboard (die Klasse `hs-aktiv` am `body`, die
die Widgets ausblendet, setzt erst `apps.js`).

## Lizenz

AGPL-3.0 (siehe [LICENSE](LICENSE)); die Schrift Quicksand steht unter der SIL Open Font License
([fonts/OFL.txt](fonts/OFL.txt)). Nextcloud ist eine Marke der Nextcloud GmbH; diese App ist kein Produkt der
Nextcloud GmbH und nicht mit ihr verbunden.
