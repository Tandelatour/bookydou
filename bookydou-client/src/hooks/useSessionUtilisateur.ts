import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import {
  ErreurAuthentificationApi,
  observerAuthentificationFirebase,
  recupererUtilisateurCourant,
} from '../services/authentification'
import { ecrireMemoireLocale, lireMemoireLocale, viderMemoireLocale } from '../services/memoireLocale'

const cleMemoireUtilisateur = 'utilisateur'

function memoriserUtilisateur(utilisateur: UtilisateurConnecteDto | null): void {
  if (utilisateur) ecrireMemoireLocale(cleMemoireUtilisateur, utilisateur)
  else viderMemoireLocale()
}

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
  // Le dernier compte connu ouvre l'application sans attendre l'API ; il est vérifié juste après.
  const [utilisateurMemorise] = useState(() => lireMemoireLocale<UtilisateurConnecteDto>(cleMemoireUtilisateur))
  const [utilisateurConnecte, setUtilisateurConnecte] = useState<UtilisateurConnecteDto | null>(utilisateurMemorise)
  const [sessionChargee, setSessionChargee] = useState(utilisateurMemorise !== null)
  const [erreurRestaurationSession, setErreurRestaurationSession] = useState(false)
  const utilisateurConnecteRef = useRef<UtilisateurConnecteDto | null>(utilisateurMemorise)

  const actualiserUtilisateurConnecte = useCallback(async () => {
    setErreurRestaurationSession(false)

    try {
      const utilisateur = await recupererUtilisateurCourant()
      utilisateurConnecteRef.current = utilisateur
      memoriserUtilisateur(utilisateur)
      setUtilisateurConnecte(utilisateur)
      return utilisateur
    }
    catch (erreur) {
      if (erreur instanceof ErreurAuthentificationApi && erreur.codeStatut === 401) {
        utilisateurConnecteRef.current = null
        memoriserUtilisateur(null)
        setUtilisateurConnecte(null)
        return null
      }

      // Une coupure réseau ne signifie pas que la session est expirée : un compte déjà
      // connu reste affiché avec ses dernières données.
      if (!utilisateurConnecteRef.current) setErreurRestaurationSession(true)
      return utilisateurConnecteRef.current
    }
    finally {
      setSessionChargee(true)
    }
  }, [])

  const definirUtilisateurConnecte = useCallback((utilisateur: UtilisateurConnecteDto | null) => {
    utilisateurConnecteRef.current = utilisateur
    memoriserUtilisateur(utilisateur)
    setUtilisateurConnecte(utilisateur)
    setSessionChargee(true)
  }, [])

  useEffect(() => {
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
