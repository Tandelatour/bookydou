import { useEffect, useRef, useState } from 'react'
import type { ModeAffichageLivresCollection } from '../components/collections/SelecteurAffichageLivresCollection'

function cleModeAffichage(utilisateurId: number): string {
  return `bookydou.mode-affichage-livres.${utilisateurId}`
}

// Retient, pour chaque compte, l'affichage choisi (liste ou cartes) pour les livres d'une collection.
export function useModeAffichageLivres(utilisateurId: number | undefined) {
  const [modeAffichage, setModeAffichage] = useState<ModeAffichageLivresCollection>('liste')
  const initialisePour = useRef<number | null>(null)

  useEffect(() => {
    if (!utilisateurId || initialisePour.current === utilisateurId) return

    const modeMemorise = localStorage.getItem(cleModeAffichage(utilisateurId))
    if (modeMemorise === 'liste' || modeMemorise === 'cartesPetites' || modeMemorise === 'cartesMoyennes' || modeMemorise === 'sagas') {
      setModeAffichage(modeMemorise)
    }
    initialisePour.current = utilisateurId
  }, [utilisateurId])

  function changerModeAffichage(mode: ModeAffichageLivresCollection) {
    setModeAffichage(mode)
    if (utilisateurId) localStorage.setItem(cleModeAffichage(utilisateurId), mode)
  }

  return [modeAffichage, changerModeAffichage] as const
}
