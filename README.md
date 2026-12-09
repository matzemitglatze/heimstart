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
| `js/kichat.js`, `css/kichat.css` | Chat-Leiste: Fenster in das Talk-Einzelgespräch mit dem Konto des Assistenten. Erscheint nur, wenn es das Gespräch gibt |
| `fonts/` | Quicksand als variable Schrift (Gewicht 300–700, Latein und Latein erweitert), Lizenz [OFL](fonts/OFL.txt) |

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

Fällt ein Skript aus, sieht man nach 2,5 Sekunden das normale Dashboard (die Klasse `hs-aktiv` am `body`, die
die Widgets ausblendet, setzt erst `apps.js`).

## Lizenz

AGPL-3.0 (siehe [LICENSE](LICENSE)); die Schrift Quicksand steht unter der SIL Open Font License
([fonts/OFL.txt](fonts/OFL.txt)). Nextcloud ist eine Marke der Nextcloud GmbH; diese App ist kein Produkt der
Nextcloud GmbH und nicht mit ihr verbunden.
