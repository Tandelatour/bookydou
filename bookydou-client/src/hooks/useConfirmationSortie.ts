import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router-dom'

// Demande confirmation avant de quitter un écran dont les modifications ne sont pas enregistrées.
export function useConfirmationSortie(modificationsEnAttente: boolean) {
  const sortieAutorisee = useRef(false)
  const blocage = useBlocker(({ currentLocation, nextLocation }) => (
    modificationsEnAttente && !sortieAutorisee.current && currentLocation.pathname !== nextLocation.pathname
  ))

  useEffect(() => {
    if (!modificationsEnAttente) return

    const prevenir = (evenement: BeforeUnloadEvent) => {
      if (!sortieAutorisee.current) evenement.preventDefault()
    }
    window.addEventListener('beforeunload', prevenir)
    return () => window.removeEventListener('beforeunload', prevenir)
  }, [modificationsEnAttente])

  return {
    confirmationOuverte: blocage.state === 'blocked',
    autoriserSortie: () => {
      sortieAutorisee.current = true
    },
    quitter: () => blocage.proceed?.(),
    rester: () => blocage.reset?.(),
  }
}
