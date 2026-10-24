import { useEffect } from 'react'
import { useSessionUtilisateur } from './useSessionUtilisateur'
import { retirerEcranDemarrage } from '../utils/ecranDemarrage'

const DELAI_MAXIMUM_POLICES_MS = 1500

// Attend que la session soit connue et que les polices soient prêtes pour
// éviter un premier affichage qui change de forme sous les yeux.
export function useFinEcranDemarrage() {
  const { sessionChargee } = useSessionUtilisateur()

  useEffect(() => {
    if (!sessionChargee) {
      return
    }

    let annule = false
    const delaiPolices = new Promise((resoudre) => window.setTimeout(resoudre, DELAI_MAXIMUM_POLICES_MS))

    void Promise.race([document.fonts.ready, delaiPolices]).then(() => {
      if (!annule) {
        retirerEcranDemarrage()
      }
    })

    return () => {
      annule = true
    }
  }, [sessionChargee])
}
