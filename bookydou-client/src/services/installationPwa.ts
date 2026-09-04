import { envoyerRequeteApi } from './api'

const CLE_IDENTIFIANT_INSTALLATION = 'bookydou.pwa.identifiant-installation'

export interface EvenementInstallationPwa extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let evenementInstallationEnAttente: EvenementInstallationPwa | null = null
const abonnes = new Set<() => void>()

function notifierChangement() {
  abonnes.forEach((abonne) => abonne())
}

function obtenirPlateforme() {
  const agentUtilisateur = navigator.userAgent

  if (/iPhone|iPad|iPod/.test(agentUtilisateur)) return 'iOS'
  if (/Android/.test(agentUtilisateur)) return 'Android'
  return 'Ordinateur'
}

function obtenirIdentifiantInstallation() {
  const identifiantExistant = window.localStorage.getItem(CLE_IDENTIFIANT_INSTALLATION)
  if (identifiantExistant) return identifiantExistant

  const identifiantInstallation = crypto.randomUUID()
  window.localStorage.setItem(CLE_IDENTIFIANT_INSTALLATION, identifiantInstallation)
  return identifiantInstallation
}

export async function enregistrerInstallationPwa() {
  try {
    await envoyerRequeteApi('/pwa/installations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifiantInstallation: obtenirIdentifiantInstallation(),
        plateforme: obtenirPlateforme(),
      }),
    })
  }
  catch {
    // Le comptage ne doit jamais gêner l'installation ou l'utilisation de l'application.
  }
}

export function initialiserInstallationPwa() {
  const estApplicationAutonome = window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true

  if (estApplicationAutonome) {
    void enregistrerInstallationPwa()
  }

  window.addEventListener('beforeinstallprompt', (evenement) => {
    evenement.preventDefault()
    evenementInstallationEnAttente = evenement as EvenementInstallationPwa
    notifierChangement()
  })

  window.addEventListener('appinstalled', () => {
    evenementInstallationEnAttente = null
    notifierChangement()
    void enregistrerInstallationPwa()
  })
}

export function obtenirEvenementInstallationPwa() {
  return evenementInstallationEnAttente
}

export function viderEvenementInstallationPwa() {
  evenementInstallationEnAttente = null
  notifierChangement()
}

export function surveillerInstallationPwa(abonne: () => void) {
  abonnes.add(abonne)
  return () => abonnes.delete(abonne)
}
