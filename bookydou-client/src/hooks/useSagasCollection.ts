import { useEffect, useRef, useState } from 'react'
import type { CollectionDetailDto } from '../dto/collections/CollectionDto'
import type { SagasCollectionDto } from '../dto/collections/SagasCollectionDto'
import { listerSagasCollection, rechercherSeries } from '../services/series'

const NOMBRE_MAX_ESSAIS = 5
const DELAI_ENTRE_ESSAIS_MS = 3000

// Sagas d'une collection. Celles dont la liste de tomes n'est pas encore connue sont cherchées une par une,
// tant que l'écran reste ouvert, pour ménager les catalogues gratuits.
export function useSagasCollection(collection: CollectionDetailDto) {
  const { collectionId, livres } = collection
  const [resultat, setResultat] = useState<{ collectionId: number, sagas: SagasCollectionDto } | null>(null)
  const [cleEnVerification, setCleEnVerification] = useState<string | null>(null)
  const [estEnErreur, setEstEnErreur] = useState(false)
  const clesVerifieesRef = useRef(new Set<string>())

  useEffect(() => {
    let estAbandonne = false

    async function charger(): Promise<SagasCollectionDto | null> {
      const sagas = await listerSagasCollection(collectionId)
      if (estAbandonne) return null
      setResultat({ collectionId, sagas })
      return sagas
    }

    async function attendreCatalogues(nom: string) {
      for (let essai = 0; essai < NOMBRE_MAX_ESSAIS && !estAbandonne; essai += 1) {
        const { estPartiel } = await rechercherSeries({ terme: nom, collectionId: null })
        if (!estPartiel || estAbandonne) return
        // Les tomes déjà trouvés s'affichent sans attendre le catalogue le plus lent.
        if (essai === 0) await charger()
        await new Promise((resoudre) => window.setTimeout(resoudre, DELAI_ENTRE_ESSAIS_MS))
      }
    }

    async function chargerPuisVerifier() {
      setEstEnErreur(false)
      let sagas: SagasCollectionDto | null
      try {
        sagas = await charger()
      }
      catch {
        if (!estAbandonne) setEstEnErreur(true)
        return
      }

      try {
        while (sagas) {
          const saga = sagas.sagas.find(({ cle, etat }) => (
            etat === 'AVerifier' && !clesVerifieesRef.current.has(`${collectionId}|${cle}`)
          ))
          if (!saga) return
          setCleEnVerification(saga.cle)
          await attendreCatalogues(saga.nom)
          if (estAbandonne) return
          clesVerifieesRef.current.add(`${collectionId}|${saga.cle}`)
          sagas = await charger()
        }
      }
      catch {
        // Les sagas déjà connues restent affichées ; les autres seront cherchées à la prochaine ouverture.
      }
      finally {
        if (!estAbandonne) setCleEnVerification(null)
      }
    }

    void chargerPuisVerifier()
    return () => {
      estAbandonne = true
    }
  }, [collectionId, livres])

  return {
    sagas: resultat?.collectionId === collectionId ? resultat.sagas : null,
    cleEnVerification,
    estEnErreur,
  }
}
