import { useCallback, useEffect, useState } from 'react'
import {
  enregistrerInstallationPwa,
  obtenirEvenementInstallationPwa,
  surveillerInstallationPwa,
  viderEvenementInstallationPwa,
} from '../services/installationPwa'

type NavigatorAvecInstallation = Navigator & {
  standalone?: boolean
  getInstalledRelatedApps?: () => Promise<unknown[]>
}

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
  const [evenementInstallation, definirEvenementInstallation] = useState(obtenirEvenementInstallationPwa)
  const [estAutonome, definirEstAutonome] = useState(false)
  const [estIphone, definirEstIphone] = useState(false)
  const [estDejaInstallee, definirEstDejaInstallee] = useState(false)

  useEffect(() => {
    definirEstAutonome(estApplicationAutonome())
    definirEstIphone(estSafariIphone())

    // Chrome sur Android sait dire si l'application est déjà installée (grâce à
    // « related_applications » dans le manifeste) ; ailleurs, la question reste sans réponse.
    void (navigator as NavigatorAvecInstallation).getInstalledRelatedApps?.()
      .then(applications => definirEstDejaInstallee(applications.length > 0))
      .catch(() => undefined)

    if (estApplicationAutonome()) {
      void enregistrerInstallationPwa()
    }

    const arreterSurveillance = surveillerInstallationPwa(() => {
      definirEvenementInstallation(obtenirEvenementInstallationPwa())
      definirEstAutonome(estApplicationAutonome())
    })

    return () => {
      arreterSurveillance()
    }
  }, [])

  const lancerInstallation = useCallback(async () => {
    if (!evenementInstallation) return

    await evenementInstallation.prompt()
    await evenementInstallation.userChoice
    viderEvenementInstallationPwa()
  }, [evenementInstallation])

  const peutAfficherInvitation = !estAutonome
  const installationAutomatiqueDisponible = evenementInstallation !== null

  return {
    estDejaInstallee,
    estIphone,
    installationAutomatiqueDisponible,
    peutAfficherInvitation,
    lancerInstallation,
  }
}
