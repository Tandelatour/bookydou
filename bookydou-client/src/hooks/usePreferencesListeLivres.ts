import { useMemo } from 'react'
import type { CollectionLivreDto } from '../dto/collections/CollectionDto'
import {
  clePreferencesTableau,
  filtresInitiaux,
  triInitial,
  type FiltresTableau,
  type TailleTypographieTableau,
  type TriTableau,
} from '../modeles/tableauLivresCollection'
import { construireOptions, filtrerLivres, normaliserFiltresTableau, trierLivres } from '../utils/tableauLivresCollection'
import { useEtatLocal } from './useEtatLocal'

// Recherche, filtres, tri et taille du texte, retenus d'une visite à l'autre, avec les livres qui en résultent.
export function usePreferencesListeLivres(collectionId: number, livres: CollectionLivreDto[]) {
  const [recherche, setRecherche] = useEtatLocal(`${clePreferencesTableau}-recherche-${collectionId}`, '')
  const [filtresBruts, setFiltres] = useEtatLocal<FiltresTableau>(`${clePreferencesTableau}-filtres-${collectionId}`, filtresInitiaux)
  const [tri, setTri] = useEtatLocal<TriTableau>(`${clePreferencesTableau}-tri-${collectionId}`, triInitial)
  const [tailleTypographie, setTailleTypographie] = useEtatLocal<TailleTypographieTableau>(
    `${clePreferencesTableau}-taille-typographie`,
    'normale',
  )
  const filtres = useMemo(() => normaliserFiltresTableau(filtresBruts), [filtresBruts])
  const options = useMemo(() => construireOptions(livres), [livres])
  const livresFiltres = useMemo(() => filtrerLivres(livres, recherche, filtres), [filtres, livres, recherche])
  const livresTries = useMemo(() => trierLivres(livresFiltres, tri), [livresFiltres, tri])

  function reinitialiserPreferences() {
    setRecherche('')
    setFiltres(filtresInitiaux)
    setTri(triInitial)
    setTailleTypographie('normale')
  }

  return {
    recherche, setRecherche, filtres, setFiltres, tri, setTri, tailleTypographie, setTailleTypographie,
    options, livresTries, reinitialiserPreferences,
  }
}
