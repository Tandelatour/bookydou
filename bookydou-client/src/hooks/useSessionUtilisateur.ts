import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import {
  ErreurAuthentificationApi,
  recupererUtilisateurCourant,
} from '../services/authentification'

type ValeurSessionUtilisateur = {
  utilisateurConnecte: UtilisateurConnecteDto | null
  sessionChargee: boolean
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
  const chargementInitialLance = useRef(false)

  const actualiserUtilisateurConnecte = useCallback(async () => {
    try {
      const utilisateur = await recupererUtilisateurCourant()
      setUtilisateurConnecte(utilisateur)
      return utilisateur
    }
    catch (erreur) {
      if (erreur instanceof ErreurAuthentificationApi && erreur.codeStatut === 401) {
        setUtilisateurConnecte(null)
        return null
      }

      throw erreur
    }
    finally {
      setSessionChargee(true)
    }
  }, [])

  const definirUtilisateurConnecte = useCallback((utilisateur: UtilisateurConnecteDto | null) => {
    setUtilisateurConnecte(utilisateur)
    setSessionChargee(true)
  }, [])

  useEffect(() => {
    if (chargementInitialLance.current) {
      return
    }

    chargementInitialLance.current = true
    void actualiserUtilisateurConnecte()
  }, [actualiserUtilisateurConnecte])

  return createElement(
    ContexteSessionUtilisateur.Provider,
    {
      value: {
        utilisateurConnecte,
        sessionChargee,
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
