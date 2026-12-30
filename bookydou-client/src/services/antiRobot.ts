import type { ConfigurationAntiRobotDto } from '../dto/utilisateurs/ConfigurationAntiRobotDto'
import { envoyerRequeteApiAvecCorps } from './api'
import i18n from './i18n'

interface OptionsTurnstile {
  sitekey: string
  appearance: 'interaction-only'
  language: string
  retry: 'never'
  callback: (jeton: string) => void
  'before-interactive-callback': () => void
  'error-callback': () => boolean
  'timeout-callback': () => void
  'unsupported-callback': () => void
}

interface Turnstile {
  render: (conteneur: HTMLElement, options: OptionsTurnstile) => string | undefined
  remove: (identifiant: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

export const EN_TETE_JETON_ANTI_ROBOT = 'X-Jeton-Anti-Robot'

const ADRESSE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const DELAI_MAX_MS = 30_000

let chargementScript: Promise<Turnstile> | null = null

function chargerTurnstile(): Promise<Turnstile> {
  chargementScript ??= new Promise<Turnstile>((resoudre, rejeter) => {
    const script = document.createElement('script')
    const echouer = () => {
      script.remove()
      chargementScript = null
      rejeter(new Error('Contrôle anti-robot indisponible.'))
    }
    script.src = ADRESSE_SCRIPT
    script.async = true
    script.onload = () => {
      if (window.turnstile) resoudre(window.turnstile)
      else echouer()
    }
    script.onerror = echouer
    document.head.append(script)
  })
  return chargementScript
}

// Le plus souvent invisible : la fenêtre ne s'affiche que si une case doit être cochée.
function demanderJeton(turnstile: Turnstile, cleSite: string): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const fond = document.createElement('div')
    fond.className = 'controle-anti-robot'
    const conteneur = document.createElement('div')
    fond.append(conteneur)
    document.body.append(fond)

    let identifiant: string | undefined
    let estTermine = false
    const terminer = (suite: () => void) => {
      if (estTermine) return
      estTermine = true
      window.clearTimeout(temporisation)
      if (identifiant) turnstile.remove(identifiant)
      fond.remove()
      suite()
    }
    const echouer = () => terminer(() => rejeter(new Error('Contrôle anti-robot non réussi.')))
    const temporisation = window.setTimeout(echouer, DELAI_MAX_MS)

    fond.addEventListener('click', (evenement) => {
      if (evenement.target === fond) echouer()
    })

    try {
      identifiant = turnstile.render(conteneur, {
        sitekey: cleSite,
        appearance: 'interaction-only',
        language: i18n.language,
        retry: 'never',
        callback: (jeton) => terminer(() => resoudre(jeton)),
        'before-interactive-callback': () => {
          window.clearTimeout(temporisation)
          fond.classList.add('controle-anti-robot-visible')
        },
        'error-callback': () => {
          echouer()
          return true
        },
        'timeout-callback': echouer,
        'unsupported-callback': echouer,
      })
    }
    catch {
      echouer()
    }
  })
}

// Renvoie null quand le contrôle n'est pas activé sur le serveur.
export async function obtenirJetonAntiRobot(): Promise<string | null> {
  const { response, corps } = await envoyerRequeteApiAvecCorps<ConfigurationAntiRobotDto>('/auth/anti-robot')
  if (!response.ok || !corps?.cleSite) return null

  return demanderJeton(await chargerTurnstile(), corps.cleSite)
}
