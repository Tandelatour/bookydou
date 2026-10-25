// Détecte une nouvelle version installée en arrière-plan et l'active à la demande :
// l'utilisateur n'a plus besoin de fermer complètement l'application.
const INTERVALLE_VERIFICATION_MS = 30 * 60 * 1000

let versionEnAttente: ServiceWorker | null = null
let rechargementDemande = false
const abonnes = new Set<() => void>()

function signalerChangement(): void {
  for (const abonne of abonnes) abonne()
}

function definirVersionEnAttente(worker: ServiceWorker | null): void {
  versionEnAttente = worker
  signalerChangement()
}

// Une version « installed » alors qu'une autre contrôle déjà la page est une mise à jour ;
// sans contrôleur, c'est la toute première installation : rien à proposer.
function surveillerInstallation(enregistrement: ServiceWorkerRegistration): void {
  const nouvelleVersion = enregistrement.installing
  if (!nouvelleVersion) return

  nouvelleVersion.addEventListener('statechange', () => {
    if (nouvelleVersion.state === 'installed' && navigator.serviceWorker.controller) {
      definirVersionEnAttente(nouvelleVersion)
    }
  })
}

function verifierMiseAJour(enregistrement: ServiceWorkerRegistration): void {
  void enregistrement.update().catch(() => {
    // Hors connexion : la vérification sera refaite au prochain retour dans l'application.
  })
}

export function initialiserMiseAJourPwa(urlWorker: string): void {
  if (!('serviceWorker' in navigator)) return

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Recharge une seule fois, et seulement après un appui sur « Mettre à jour ».
    if (!rechargementDemande) return
    rechargementDemande = false
    window.location.reload()
  })

  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(urlWorker).then((enregistrement) => {
      if (enregistrement.waiting && navigator.serviceWorker.controller) {
        definirVersionEnAttente(enregistrement.waiting)
      }
      enregistrement.addEventListener('updatefound', () => surveillerInstallation(enregistrement))

      // Une application installée reste souvent ouverte en arrière-plan : on vérifie
      // à chaque retour dessus, et régulièrement pendant son utilisation.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') verifierMiseAJour(enregistrement)
      })
      window.setInterval(() => verifierMiseAJour(enregistrement), INTERVALLE_VERIFICATION_MS)
    })
  })
}

export function appliquerMiseAJourPwa(): void {
  if (!versionEnAttente) return
  rechargementDemande = true
  versionEnAttente.postMessage({ type: 'ACTIVER_NOUVELLE_VERSION' })
}

export function obtenirMiseAJourDisponible(): boolean {
  return versionEnAttente !== null
}

export function abonnerMiseAJourPwa(abonne: () => void): () => void {
  abonnes.add(abonne)
  return () => abonnes.delete(abonne)
}
