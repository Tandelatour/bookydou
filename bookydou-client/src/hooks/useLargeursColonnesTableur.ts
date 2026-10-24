import { clePreferencesTableau, type ColonneTableur } from '../modeles/tableauLivresCollection'
import { useEtatLocal } from './useEtatLocal'

export type LargeursColonnes = Record<string, number>

// Largeur réservée à une colonne « auto » (le titre) pour qu'elle ne disparaisse pas quand les autres s'élargissent.
const largeurMinimaleColonneAuto = '16rem'

// Mémorise les largeurs choisies à la souris, en pixels, pour toutes les collections.
export function useLargeursColonnesTableur() {
  const [largeurs, setLargeurs] = useEtatLocal<LargeursColonnes>(`${clePreferencesTableau}-largeurs`, {})

  function redimensionnerColonne(cle: string, largeur: number) {
    setLargeurs({ ...largeurs, [cle]: Math.round(largeur) })
  }

  function reinitialiserColonne(cle: string) {
    const { [cle]: _largeurRetiree, ...autresLargeurs } = largeurs
    setLargeurs(autresLargeurs)
  }

  return {
    largeurs,
    redimensionnerColonne,
    reinitialiserColonne,
    reinitialiser: () => setLargeurs({}),
  }
}

export function obtenirLargeurColonne(colonne: ColonneTableur, largeurs: LargeursColonnes) {
  const largeurChoisie = largeurs[colonne.cle]
  return largeurChoisie ? `${largeurChoisie}px` : colonne.largeur ?? 'auto'
}

// Largeur minimale du tableau : somme des colonnes, pour garder un défilement horizontal plutôt qu'écraser le titre.
export function calculerLargeurMinimaleTableau(colonnes: ColonneTableur[], largeurs: LargeursColonnes, largeurColonneOutil: string) {
  const largeursColonnes = colonnes.map((colonne) => {
    const largeur = obtenirLargeurColonne(colonne, largeurs)
    return largeur === 'auto' ? largeurMinimaleColonneAuto : largeur
  })

  return `calc(${[largeurColonneOutil, ...largeursColonnes, largeurColonneOutil].join(' + ')})`
}
