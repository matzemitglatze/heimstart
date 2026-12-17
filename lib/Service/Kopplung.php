<?php

declare(strict_types=1);

namespace OCA\Heimstart\Service;

use OCA\Heimstart\AppInfo\Application;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IAppConfig;
use OCP\Security\ISecureRandom;

/**
 * Den Assistenten mit einem Einfügen verbinden (17.12.2026, Matthias: das Einrichten auf hal war „umständlich“).
 *
 * Der Administrator klickt auf der Verwaltungsseite auf „Assistenten verbinden“ und bekommt einen Befehl mit einem **Einmal-Code**
 * (15 Minuten gültig, nur der Hash steht in der App-Einstellung). Auf dem Rechner des Assistenten eingefügt, lädt er dieses Skript
 * (KopplungController::skript), schaltet die OpenAI-Schnittstelle des Gateways ein, falls nötig, und schickt Adresse und Gateway-Token
 * einmalig zurück (KopplungController::koppeln). Das Token wird dabei nie angezeigt, und Nextcloud prüft die Verbindung, bevor es
 * speichert. Nextcloud selbst kann die Einstellungen von OpenClaw nicht ändern (es gibt keinen Verwaltungszugang, nur Chat-Nachrichten);
 * darum bleibt ein Einfügen auf dem Rechner des Assistenten.
 */
class Kopplung {
	public const GUELTIG_SEKUNDEN = 900;

	public function __construct(
		private IAppConfig $config,
		private ITimeFactory $zeit,
		private ISecureRandom $zufall,
	) {
	}

	/** @return array{code: string, bis: int} */
	public function erzeugen(): array {
		$code = $this->zufall->generate(40, ISecureRandom::CHAR_ALPHANUMERIC);
		$bis = $this->zeit->getTime() + self::GUELTIG_SEKUNDEN;
		$this->config->setValueString(Application::APP_ID, 'chat_koppel_hash', hash('sha256', $code));
		$this->config->setValueInt(Application::APP_ID, 'chat_koppel_bis', $bis);
		return ['code' => $code, 'bis' => $bis];
	}

	public function gueltig(string $code): bool {
		if (preg_match('/^[A-Za-z0-9]{40}$/', $code) !== 1) {
			return false;
		}
		$hash = $this->config->getValueString(Application::APP_ID, 'chat_koppel_hash', '');
		$bis = $this->config->getValueInt(Application::APP_ID, 'chat_koppel_bis', 0);
		return $hash !== '' && $bis >= $this->zeit->getTime() && hash_equals($hash, hash('sha256', $code));
	}

	/** Gibt es einen Code, der noch gilt und nicht eingelöst ist? */
	public function offen(): bool {
		return $this->config->getValueString(Application::APP_ID, 'chat_koppel_hash', '') !== ''
			&& $this->config->getValueInt(Application::APP_ID, 'chat_koppel_bis', 0) >= $this->zeit->getTime();
	}

	public function verbrauchen(): void {
		$this->config->deleteKey(Application::APP_ID, 'chat_koppel_hash');
		$this->config->deleteKey(Application::APP_ID, 'chat_koppel_bis');
	}

	/** Das Skript für den Rechner des Assistenten (bash, als root); die Platzhalter ersetzt dieser Dienst */
	public function skript(string $postAdresse, string $nextcloud, int $bis): string {
		$vorlage = <<<'BASH'
#!/bin/bash
# Verbindet diesen Assistenten (OpenClaw) mit dem KI-Chat von Nextcloud (Heimstart). Von Nextcloud erzeugt, einmal gültig bis %%BIS%%.
# Was passiert: (1) Die OpenAI-Schnittstelle /v1 des Gateways wird eingeschaltet, falls sie aus ist (dann startet das Gateway neu,
# Talk und Telegram sind rund 20 Sekunden still). (2) Adresse und Gateway-Token gehen einmalig an %%NEXTCLOUD%%.
# Das Token wird nirgends angezeigt und nirgends sonst gespeichert; Nextcloud prüft die Verbindung, bevor es sie übernimmt.
set -euo pipefail
POST='%%POST%%'
OC_USER=${OPENCLAW_USER:-hal}                     # Benutzer, dem OpenClaw gehört
[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen: ... | sudo bash" >&2; exit 1; }
OC_HOME=$(getent passwd "$OC_USER" | cut -d: -f6 || true)
B="$OC_HOME/.openclaw/bin/openclaw"; DATEI="$OC_HOME/.openclaw/openclaw.json"
{ [ -n "$OC_HOME" ] && [ -x "$B" ] && [ -f "$DATEI" ]; } || { echo "OpenClaw von Benutzer '$OC_USER' nicht gefunden (anderer Benutzer: OPENCLAW_USER=name ...)" >&2; exit 1; }
alsOC() { runuser -u "$OC_USER" -- env XDG_RUNTIME_DIR="/run/user/$(id -u "$OC_USER")" "$@"; }

# 1. Schnittstelle einschalten (nur wenn nötig)
IST=$(alsOC "$B" config get gateway.http.endpoints.chatCompletions.enabled 2>/dev/null | tail -1 || true)
if [ "$IST" != "true" ]; then
    alsOC "$B" config set gateway.http.endpoints.chatCompletions.enabled true --strict-json >/dev/null
    alsOC systemctl --user restart openclaw-gateway.service
    echo "Schnittstelle eingeschaltet, Gateway startet neu ..."
    for i in $(seq 1 40); do curl -fsS -m 3 -o /dev/null http://127.0.0.1:18789/healthz && break; sleep 2; done
fi

# 2. Adresse und Token an Nextcloud
ADRESSE=${ASSISTENT_ADRESSE:-http://$(hostname -I | awk '{print $1}'):18789}
python3 - "$DATEI" "$ADRESSE" "$POST" <<'PY'
import json, sys, urllib.request, urllib.error
datei, adresse, post = sys.argv[1:4]
try:
    token = json.load(open(datei))["gateway"]["auth"]["token"]
    assert isinstance(token, str) and len(token) >= 16
except Exception:
    print("Das Gateway-Token steht nicht als Text in " + datei + ". Bitte in Nextcloud von Hand eintragen.", file=sys.stderr)
    sys.exit(2)
texte = {
    "code": "Der Code ist abgelaufen oder schon benutzt. In Nextcloud einen neuen erzeugen.",
    "token": "Das Gateway lehnt sein eigenes Token ab (Nextcloud meldet: Token falsch). Gateway neu gestartet?",
    "nicht_erreichbar": "Nextcloud erreicht " + adresse + " nicht (Netz, Firewall, Adresse?). Andere Adresse: ASSISTENT_ADRESSE=http://... davor setzen.",
    "schnittstelle_aus": "Das Gateway antwortet, aber die Schnittstelle /v1 ist noch aus. Bitte nach ein paar Sekunden noch einmal versuchen.",
    "adresse": "Nextcloud lehnt die Adresse " + adresse + " ab.",
}
req = urllib.request.Request(post, data=json.dumps({"url": adresse, "token": token}).encode(), headers={"Content-Type": "application/json"}, method="POST")
try:
    urllib.request.urlopen(req, timeout=90).read()
    print("Verbunden: Nextcloud nutzt jetzt diesen Assistenten (" + adresse + ").")
except urllib.error.HTTPError as e:
    try:
        d = json.load(e)
    except Exception:
        d = {}
    print(texte.get(d.get("fehler"), "Nextcloud hat abgelehnt (HTTP %d)." % e.code), file=sys.stderr)
    sys.exit(1)
except Exception as e:
    print("Nextcloud nicht erreichbar: %s" % e, file=sys.stderr)
    sys.exit(1)
PY
BASH;
		return str_replace(
			['%%POST%%', '%%NEXTCLOUD%%', '%%BIS%%'],
			[$postAdresse, $nextcloud, gmdate('H:i \U\T\C', $bis)],
			$vorlage,
		) . "\n";
	}
}
