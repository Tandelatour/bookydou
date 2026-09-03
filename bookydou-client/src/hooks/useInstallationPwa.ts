import { useCallback, useEffect, useState } from 'react'

const CLE_INVITATION_FERMEE = 'bookydou.pwa.installation-fermee'

interface EvenementInstallationPwa extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type NavigatorAvecInstallation = Navigator & { standalone?: boolean }

function estApplicationAutonome() {
  const navigateur = navigator as NavigatorAvecInstallation

  return window.matchMedia('(display-mode: standalone)').matches || navigateur.standalone === true
}

function estSafariIphone() {
  const agentUtilisateur = navigator.userAgent
  const estIphoneOuIpad = /iPhone|iPad|iPod/.test(agentUtilisateur)
  const estNavigateurWebkit = /Safari/.test(agentUtilisateur) && !/CriOS|FxiOS|EdgiOS/.test(agentUtilisateur)

  return estIphoneOuIpad && estNavigateurWebkit
}

export function useInstallationPwa() {
  const [evenementInstallation, definirEvenementInstallation] = useState<EvenementInstallationPwa | null>(null)
  const [estAutonome, definirEstAutonome] = useState(false)
  const [invitationFermee, definirInvitationFermee] = useState(false)
  const [estIphone, definirEstIphone] = useState(false)

  useEffect(() => {
    definirEstAutonome(estApplicationAutonome())
    definirEstIphone(estSafariIphone())
    definirInvitationFermee(window.localStorage.getItem(CLE_INVITATION_FERMEE) === 'true')

    const recevoirEvenementInstallation = (evenement: Event) => {
      evenement.preventDefault()
      definirEvenementInstallation(evenement as EvenementInstallationPwa)
    }
    const confirmerInstallation = () => {
      definirEstAutonome(true)
      definirEvenementInstallation(null)
    }

    window.addEventListener('beforeinstallprompt', recevoirEvenementInstallation)
    window.addEventListener('appinstalled', confirmerInstallation)

    return () => {
      window.removeEventListener('beforeinstallprompt', recevoirEvenementInstallation)
      window.removeEventListener('appinstalled', confirmerInstallation)
    }
  }, [])

  const fermerInvitation = useCallback(() => {
    window.localStorage.setItem(CLE_INVITATION_FERMEE, 'true')
    definirInvitationFermee(true)
  }, [])

  const lancerInstallation = useCallback(async () => {
    if (!evenementInstallation) return

    await evenementInstallation.prompt()
    const choixInstallation = await evenementInstallation.userChoice
    if (choixInstallation.outcome === 'dismissed') {
      window.localStorage.setItem(CLE_INVITATION_FERMEE, 'true')
      definirInvitationFermee(true)
    }
    definirEvenementInstallation(null)
  }, [evenementInstallation])

  const peutAfficherInvitation = !estAutonome && !invitationFermee
  const installationAutomatiqueDisponible = evenementInstallation !== null

  return {
    estIphone,
    installationAutomatiqueDisponible,
    peutAfficherInvitation: peutAfficherInvitation && (installationAutomatiqueDisponible || estIphone),
    fermerInvitation,
    lancerInstallation,
  }
}
