<?php

declare(strict_types=1);

namespace OCA\Heimstart\Controller;

use OCA\Heimstart\Service\Freigabe;
use OCA\Heimstart\Service\Symbole;
use OCP\App\IAppManager;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\UserRateLimit;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\DataResponse;
use OCP\AppFramework\Http\EmptyContentSecurityPolicy;
use OCP\AppFramework\Http\Response;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCP\IUserSession;
use OCP\L10N\IFactory;
use OCP\Lock\ILockingProvider;
use OCP\Lock\LockedException;
use OCP\INavigationManager;
use OCP\Server;
use Psr\Log\LoggerInterface;

/**
 * Neue Apps aus dem Nextcloud-App-Store auf der Startseite laden (17.12.2026, Matthias): Jedes Konto darf eine App
 * installieren, aber nur eine, die der Administrator freigegeben hat (Freigabe.php). Die Verwaltungsseite
 * (Settings/Admin.php) pflegt die Liste über alle() und freigeben(); diese beiden Aufrufe gehen nur mit Administrator-Konto
 * (ohne #[NoAdminRequired] verlangt Nextcloud das).
 *
 * Installiert wird mit denselben Klassen wie auf der Seite „Apps“ der Nextcloud (OC\Installer: Herunterladen, Prüfen
 * der Signatur gegen die Nextcloud-Wurzelzertifikate, Einrichten) und gilt für die ganze Instanz, nicht nur für das Konto.
 */
class StoreController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private Freigabe $freigabe,
		private Symbole $symbole,
		private IURLGenerator $urls,
		private IAppManager $appManager,
		private IUserSession $session,
		private IFactory $sprachen,
		private LoggerInterface $logger,
	) {
		parent::__construct($appName, $request);
	}

	/** Freigegebene, noch nicht installierte Apps mit Name und Kurzbeschreibung (für das Fenster „Neue Apps“) */
	#[NoAdminRequired]
	public function liste(): DataResponse {
		if ($this->session->getUser() === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		$gesucht = $this->freigabe->installierbar();
		$apps = [];
		try {
			foreach ($this->storeApps() as $app) {
				if (in_array($app['id'], $gesucht, true)) {
					$zeile = $this->kurz($app);
					$zeile['icon'] = $this->urls->linkToRoute('heimstart.store.icon', ['app' => $app['id']]);
					$apps[] = $zeile;
				}
			}
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: App-Store nicht lesbar', ['exception' => $e]);
			return new DataResponse(['fehler' => 'store'], Http::STATUS_BAD_GATEWAY);
		}
		usort($apps, static fn (array $a, array $b): int => strcasecmp($a['name'], $b['name']));
		return new DataResponse(['apps' => $apps]);
	}

	#[NoAdminRequired]
	#[UserRateLimit(limit: 10, period: 900)]
	public function installieren(string $app): DataResponse {
		$nutzer = $this->session->getUser();
		if ($nutzer === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		$kennung = strtolower(trim($app));
		// 1. Nur freigegebene Apps, und nur, wenn der Store überhaupt Apps installieren darf
		if (!Freigabe::gueltig($kennung) || !$this->freigabe->istFreigegeben($kennung)) {
			return new DataResponse(['fehler' => 'nicht_freigegeben'], Http::STATUS_FORBIDDEN);
		}
		if (!$this->freigabe->storeErlaubt()) {
			return new DataResponse(['fehler' => 'store_aus'], Http::STATUS_SERVICE_UNAVAILABLE);
		}
		// 2. Schon da (zum Beispiel gerade von jemand anderem installiert): nichts tun, das Symbol liefern
		if ($this->appManager->isEnabledForAnyone($kennung)) {
			if ($this->appManager->isEnabledForUser($kennung, $nutzer)) {
				return new DataResponse(['ok' => true, 'eintrag' => $this->eintrag($kennung)]);
			}
			return new DataResponse(['fehler' => 'schon_da'], Http::STATUS_CONFLICT);
		}
		// 3. Nur ein Installationslauf je App gleichzeitig
		$sperre = Server::get(ILockingProvider::class);
		$sperrName = 'heimstart/install/' . $kennung;
		try {
			$sperre->acquireLock($sperrName, ILockingProvider::LOCK_EXCLUSIVE);
		} catch (LockedException $e) {
			return new DataResponse(['fehler' => 'gesperrt'], Http::STATUS_CONFLICT);
		}
		try {
			@set_time_limit(300);
			$installer = Server::get(\OC\Installer::class);
			// Nur Apps aus dem Store (mit Signaturprüfung); eine schon heruntergeladene, aber ausgeschaltete App einfach einrichten
			if (!$installer->isDownloaded($kennung)) {
				$installer->downloadApp($kennung);
			}
			$installer->installApp($kennung);
			$this->appManager->enableApp($kennung);
			$this->logger->warning('heimstart: App "' . $kennung . '" von Konto "' . $nutzer->getUID() . '" aus dem App-Store installiert (freigegeben)');
		} catch (\Throwable $e) {
			$this->logger->error('heimstart: App "' . $kennung . '" ließ sich nicht installieren', ['exception' => $e]);
			return new DataResponse(['fehler' => 'fehler'], Http::STATUS_INTERNAL_SERVER_ERROR);
		} finally {
			$sperre->releaseLock($sperrName, ILockingProvider::LOCK_EXCLUSIVE);
		}
		return new DataResponse(['ok' => true, 'eintrag' => $this->eintrag($kennung)]);
	}

	/**
	 * Das Symbol einer freigegebenen App als Bild (aus ihrem Release-Archiv, siehe Symbole.php); 404, wenn es keins gibt. Nur
	 * freigegebene Apps, damit niemand beliebige Archive laden lassen kann.
	 */
	#[NoAdminRequired]
	#[NoCSRFRequired]
	#[UserRateLimit(limit: 120, period: 600)]
	public function icon(string $app): Response {
		if ($this->session->getUser() === null) {
			return new DataResponse(['fehler' => 'nicht_angemeldet'], Http::STATUS_UNAUTHORIZED);
		}
		$kennung = strtolower($app);
		if (!Freigabe::gueltig($kennung) || !$this->freigabe->istFreigegeben($kennung)) {
			return new DataResponse([], Http::STATUS_NOT_FOUND);
		}
		$svg = null;
		try {
			foreach ($this->storeApps() as $eintrag) {
				if ($eintrag['id'] === $kennung) {
					$svg = $this->symbole->holen($eintrag);
					break;
				}
			}
		} catch (\Throwable $e) {
			$this->logger->info('heimstart: Symbol von "' . $kennung . '" nicht lesbar', ['exception' => $e]);
		}
		if ($svg === null) {
			return new DataResponse([], Http::STATUS_NOT_FOUND);
		}
		$antwort = new DataDisplayResponse($svg, Http::STATUS_OK, ['Content-Type' => 'image/svg+xml']);
		$antwort->setContentSecurityPolicy(new EmptyContentSecurityPolicy());   // „default-src 'none'“: kein Skript, selbst bei direktem Aufruf
		$antwort->cacheFor(3600);
		return $antwort;
	}

	/** Nur Administrator: alle Apps des Stores für die Verwaltungsseite, dazu die Freigaben */
	public function alle(): DataResponse {
		try {
			$apps = [];
			foreach ($this->storeApps() as $app) {
				$zeile = $this->kurz($app);
				$zeile['installiert'] = $this->appManager->isEnabledForAnyone($app['id']);
				$zeile['kategorien'] = array_values($app['categories'] ?? []);
				$apps[] = $zeile;
			}
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: App-Store nicht lesbar', ['exception' => $e]);
			return new DataResponse(['fehler' => 'store', 'freigegeben' => $this->freigabe->liste()], Http::STATUS_BAD_GATEWAY);
		}
		usort($apps, static fn (array $a, array $b): int => strcasecmp($a['name'], $b['name']));
		return new DataResponse([
			'apps' => $apps,
			'freigegeben' => $this->freigabe->liste(),
			'storeErlaubt' => $this->freigabe->storeErlaubt(),
		]);
	}

	/** Nur Administrator: die freigegebenen Apps ersetzen (Kennungen durch Komma getrennt) */
	public function freigeben(string $apps): DataResponse {
		$this->freigabe->setzen(preg_split('/[\s,;]+/', strtolower($apps)) ?: []);
		return new DataResponse(['ok' => true, 'freigegeben' => $this->freigabe->liste()]);
	}

	/** @return list<array<string, mixed>> */
	private function storeApps(): array {
		return array_values(Server::get(\OC\App\AppStore\Fetcher\AppFetcher::class)->get());
	}

	/** @param array<string, mixed> $app */
	private function kurz(array $app): array {
		$sprache = substr($this->sprachen->findLanguage(), 0, 2);
		$text = $app['translations'][$sprache] ?? $app['translations']['en'] ?? [];
		return [
			'id' => (string)$app['id'],
			'name' => (string)($text['name'] ?? $app['id']),
			'summary' => (string)($text['summary'] ?? ''),
		];
	}

	/**
	 * Der Navigationseintrag der gerade eingeschalteten App im selben Aufbau wie der Startwert core/apps, den apps.js liest
	 * (null, wenn die App keinen Menüpunkt hat, etwa ein Hintergrunddienst).
	 */
	private function eintrag(string $kennung): ?array {
		try {
			$navigation = Server::get(INavigationManager::class);
			$navigation->clear();
			foreach ($navigation->getAll() as $eintrag) {
				if (($eintrag['app'] ?? $eintrag['id'] ?? '') === $kennung && ($eintrag['type'] ?? '') === 'link' && !empty($eintrag['href'])) {
					return $eintrag;
				}
			}
		} catch (\Throwable $e) {
			$this->logger->warning('heimstart: Menüeintrag von "' . $kennung . '" nicht lesbar', ['exception' => $e]);
		}
		return null;
	}
}
