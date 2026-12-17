<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\AppInfo\Application;
use OCA\Heimstart\Service\Assistent;
use OCA\Heimstart\Service\Kopplung;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\DataResponse;
use OCP\AppFramework\Http\Response;
use OCP\IAppConfig;
use OCP\IRequest;
use OCP\IURLGenerator;
use Psr\Log\LoggerInterface;

/**
 * Den Assistenten mit einem Einfügen verbinden (siehe Service/Kopplung.php). code() ist nur für Administratoren; skript() und
 * koppeln() sind öffentlich, aber nur mit dem Einmal-Code des Administrators (40 Zeichen, 15 Minuten, einmal) und mit Begrenzung der Versuche.
 */
class KopplungController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private Kopplung $kopplung,
		private Assistent $assistent,
		private IAppConfig $config,
		private IURLGenerator $urls,
		private LoggerInterface $logger,
	) {
		parent::__construct($appName, $request);
	}

	/** Nur Administrator: neuen Code erzeugen und den fertigen Befehl für den Rechner des Assistenten liefern */
	public function code(): DataResponse {
		$c = $this->kopplung->erzeugen();
		$adresse = $this->urls->linkToRouteAbsolute('heimstart.kopplung.skript', ['code' => $c['code']]);
		return new DataResponse(['befehl' => "curl -fsSL '" . $adresse . "' | sudo bash", 'bis' => $c['bis']]);
	}

	/** Nur Administrator: Wartet noch ein Code auf seine Einlösung? (die Verwaltungsseite fragt das, bis die Verbindung steht) */
	public function stand(): DataResponse {
		return new DataResponse(['offen' => $this->kopplung->offen()]);
	}

	/** Das Skript für den Rechner des Assistenten (nur mit gültigem Code) */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 20, period: 300)]
	public function skript(string $code): Response {
		if (!$this->kopplung->gueltig($code)) {
			// Als Skript mit Statuscode 200, damit „curl -fsSL … | sudo bash“ die Meldung zeigt (mit 404 bliebe es still)
			return new DataDisplayResponse("echo 'Der Code ist abgelaufen oder schon benutzt. In Nextcloud einen neuen erzeugen.' >&2; exit 1\n", Http::STATUS_OK, ['Content-Type' => 'text/x-shellscript; charset=utf-8']);
		}
		$post = $this->urls->linkToRouteAbsolute('heimstart.kopplung.koppeln', ['code' => $code]);
		$skript = $this->kopplung->skript($post, rtrim($this->urls->getAbsoluteURL('/'), '/'), $this->config->getValueInt(Application::APP_ID, 'chat_koppel_bis', 0));
		return new DataDisplayResponse($skript, Http::STATUS_OK, ['Content-Type' => 'text/x-shellscript; charset=utf-8']);
	}

	/** Adresse und Token vom Rechner des Assistenten übernehmen, nachdem Nextcloud die Verbindung geprüft hat */
	#[PublicPage]
	#[NoCSRFRequired]
	#[AnonRateLimit(limit: 10, period: 300)]
	public function koppeln(string $code, string $url = '', string $token = ''): DataResponse {
		if (!$this->kopplung->gueltig($code)) {
			return new DataResponse(['fehler' => 'code'], Http::STATUS_NOT_FOUND);
		}
		$url = rtrim(trim($url), '/');
		if (preg_match('#^https?://[A-Za-z0-9._-]+(:\d{1,5})?$#', $url) !== 1) {
			return new DataResponse(['fehler' => 'adresse'], Http::STATUS_BAD_REQUEST);
		}
		$token = trim($token);
		if (strlen($token) < 16 || strlen($token) > 512) {
			return new DataResponse(['fehler' => 'token'], Http::STATUS_BAD_REQUEST);
		}
		$ergebnis = $this->assistent->pruefen($url, $token);
		if ($ergebnis !== 'ok') {
			// Der Code bleibt gültig, damit man es nach dem Beheben noch einmal versuchen kann (er läuft nach 15 Minuten ab)
			return new DataResponse(['fehler' => $ergebnis], Http::STATUS_UNPROCESSABLE_ENTITY);
		}
		$this->config->setValueString(Application::APP_ID, 'chat_url', $url);
		$this->config->setValueString(Application::APP_ID, 'chat_token', $token, sensitive: true);
		$this->kopplung->verbrauchen();
		$this->logger->warning('heimstart: KI-Chat mit dem Assistenten unter ' . $url . ' verbunden (Einmal-Code, Anfrage von ' . $this->request->getRemoteAddress() . ')');
		return new DataResponse(['ok' => true]);
	}
}
