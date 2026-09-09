import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import {
  ErreurAuthentificationApi,
  observerAuthentificationFirebase,
  recupererUtilisateurCourant,
} from '../services/authentification'

type ValeurSessionUtilisateur = {
  utilisateurConnecte: UtilisateurConnecteDto | null
  sessionChargee: boolean
  erreurRestaurationSession: boolean
  actualiserUtilisateurConnecte: () => Promise<UtilisateurConnecteDto | null>
  definirUtilisateurConnecte: (utilisateur: UtilisateurConnecteDto | null) => void
}

const ContexteSessionUtilisateur = createContext<ValeurSessionUtilisateur | null>(null)

type SessionUtilisateurProviderProps = {
  children: ReactNode
}

export function SessionUtilisateurProvider({ children }: SessionUtilisateurProviderProps) {
  const [utilisateurConnecte, setUtilisateurConnecte] = useState<UtilisateurConnecteDto | null>(null)
  const [sessionChargee, setSessionChargee] = useState(false)
  const [erreurRestaurationSession, setErreurRestaurationSession] = useState(false)
  const utilisateurConnecteRef = useRef<UtilisateurConnecteDto | null>(null)
  const chargementInitialLance = useRef(false)

  const actualiserUtilisateurConnecte = useCallback(async () => {
    setErreurRestaurationSession(false)

    try {
      const utilisateur = await recupererUtilisateurCourant()
      utilisateurConnecteRef.current = utilisateur
      setUtilisateurConnecte(utilisateur)
      return utilisateur
    }
    catch (erreur) {
      if (erreur instanceof ErreurAuthentificationApi && erreur.codeStatut === 401) {
        utilisateurConnecteRef.current = null
        setUtilisateurConnecte(null)
        return null
      }

      // Une coupure réseau ne signifie pas que le cookie de session est expiré.
      setErreurRestaurationSession(true)
      return utilisateurConnecteRef.current
    }
    finally {
      setSessionChargee(true)
    }
  }, [])

  const definirUtilisateurConnecte = useCallback((utilisateur: UtilisateurConnecteDto | null) => {
    utilisateurConnecteRef.current = utilisateur
    setUtilisateurConnecte(utilisateur)
    setSessionChargee(true)
  }, [])

  useEffect(() => {
    if (chargementInitialLance.current) {
      return
    }

    chargementInitialLance.current = true
    const arreterObservation = observerAuthentificationFirebase(() => {
      void actualiserUtilisateurConnecte()
    })

    return arreterObservation
  }, [actualiserUtilisateurConnecte])

  return createElement(
    ContexteSessionUtilisateur.Provider,
    {
      value: {
        utilisateurConnecte,
        sessionChargee,
        erreurRestaurationSession,
        actualiserUtilisateurConnecte,
        definirUtilisateurConnecte,
      },
    },
    children,
  )
}

export function useSessionUtilisateur() {
  const contexte = useContext(ContexteSessionUtilisateur)

  if (!contexte) {
    throw new Error('useSessionUtilisateur doit être utilisé dans SessionUtilisateurProvider.')
  }

  return contexte
}

export function useUtilisateurConnecte() {
  return useSessionUtilisateur().utilisateurConnecte
}
