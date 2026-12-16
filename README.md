# heimstart – ruhige Startseite für Nextcloud

*A calm start page for Nextcloud: greeting, a chat bar to your assistant (Talk) and the apps as colourful,
movable icons. Texts in German, English, Spanish and French. Licence: AGPL-3.0.*

Kleine Nextcloud-App für das **Dashboard**, im Stil von [somethingwithai.net](https://www.somethingwithai.net/):
große, dünne Begrüßung, darunter in Graublau „Was kann … für dich tun?“, in der Mitte eine **Chat-Leiste zum
Assistenten**, darunter die **Apps** (Dateien, Talk, Kalender …) als bunte Symbole, die man verschieben kann.
Außerdem bringt sie die Schrift **Quicksand** mit (OFL), die ein eigenes Theme für ganz Nextcloud nutzen kann.

| Datei | Aufgabe |
| :-- | :-- |
| `appinfo/info.xml` | App-Beschreibung (Nextcloud 34 bis 40) |
| `lib/Listeners/BeforeTemplateRenderedListener.php` | hängt Skripte und Stile **nur** auf der Dashboard-Seite ein und gibt Konto und Name des Assistenten weiter |
| `js/apps.js`, `css/apps.css` | Aufbau der Startseite, bunte App-Symbole aus der Nextcloud-Navigation (Initial State `core/apps`). Verschieben per Ziehen (Maus), Halten und Ziehen (Finger) oder Alt + Pfeiltaste; die Reihenfolge landet in der Nutzer-Einstellung `core/apporder` |
| `appinfo/routes.php`, `lib/Controller/LayoutController.php` | `POST /apps/heimstart/layout`: speichert je Konto die Einrichtung der Startseite (Nutzer-Einstellung `heimstart/layout`, JSON); die Standard-Schnittstelle der Nextcloud nimmt für fremde Apps nichts an (HTTP 400) |
| `js/kichat.js`, `css/kichat.css` | Chat-Leiste: Fenster in das Talk-Einzelgespräch mit dem Konto des Assistenten. Erscheint nur, wenn es das Gespräch gibt |
| `fonts/` | Quicksand als variable Schrift (Gewicht 300–700, Latein und Latein erweitert), Lizenz [OFL](fonts/OFL.txt) |
| `img/intro.svg`, `img/intro-dunkel.svg` | Logo-Intro auf der Ladefläche (hell und dunkel): die Linien des Logos zeichnen sich gleichzeitig, das Logo pulsiert und blendet nach 2,2 s aus |

## Symbole einrichten (seit 0.6.0, 15.12.2026)

- **Ausblenden:** Ein Symbol ziehen; beim Ziehen erscheint unten ein Mülleimer, dort loslassen blendet es aus (nur auf der
  Startseite, die App bleibt installiert). Von Anfang an ausgeblendet: Tabellen, Aktivität, Fotos und Musik.
- **Hinzufügen:** Das „+“ hinter den Symbolen öffnet ein Fenster mit allem Ausgeblendeten und mit Verknüpfungen für neue
  Dokumente: **Text** (Word), **Tabelle** (Excel), **Präsentation** (PowerPoint) über Euro-Office
  (`/apps/eurooffice/new?name=…&dir=/` legt die Datei an und öffnet den Editor) und **Whiteboard** (eine leere
  `.whiteboard`-Datei per WebDAV, geöffnet in der Dateien-App). Sie erscheinen nur, wenn die jeweilige App aktiv ist
  (Startdaten `heimstart/moeglichkeiten`). Neue Dateien heißen „Neues Dokument 2026-12-16 11.30.05.docx“ (Stempel gegen
  gleiche Namen) und liegen im Hauptordner.
- **Gruppen** (wie auf dem iPhone): Ein Symbol auf die Mitte eines anderen ziehen und kurz halten (0,45 s, der Ring zeigt
  das Ziel): Es entsteht eine Gruppe, ein weiteres Symbol auf die Gruppe zieht es hinein. Ein Klick öffnet die Gruppe,
  dort lässt sich der Name ändern, und ein Symbol aus dem Fenster gezogen löst es aus der Gruppe; mit weniger als zwei
  Symbolen löst sich die Gruppe auf. Standard: „Office“ mit der Office-App und den vier Verknüpfungen.
- Gespeichert wird je Konto die Reihenfolge (`reihe`: App-Kennung, `x:<Art>`, `g:<Nr>`), die ausgeblendeten Apps und die Gruppen;
  die Reihenfolge der echten Apps zusätzlich wie bisher in `core/apporder` (gilt dann auch im App-Menü oben). Zurücksetzen:
  `occ user:setting <konto> heimstart layout --delete`.

## Einrichten

```bash
# Ordner als custom_apps/heimstart in die Nextcloud kopieren, dann:
occ app:enable heimstart
# Mit wem die Chat-Leiste spricht (Talk-Einzelgespräch) und wie er heißt (Vorgabe: assistent / Assistent)
occ config:app:set heimstart assistent_konto --value assistent
occ config:app:set heimstart assistent_name --value "Assistent"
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
