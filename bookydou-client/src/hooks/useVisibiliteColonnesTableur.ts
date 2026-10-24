import { clePreferencesTableau, colonnesMasqueesParDefaut, type ColonneTableur } from '../modeles/tableauLivresCollection'
import { useEtatLocal } from './useEtatLocal'

// Mémorise par collection les colonnes que l'utilisateur a choisi d'afficher.
export function useVisibiliteColonnesTableur(collectionId: number, colonnes: ColonneTableur[]) {
  const [colonnesMasquees, setColonnesMasquees] = useEtatLocal<string[]>(
    `${clePreferencesTableau}-masquees-${collectionId}`,
    colonnesMasqueesParDefaut,
  )

  function basculerColonne(cle: string) {
    setColonnesMasquees(colonnesMasquees.includes(cle)
      ? colonnesMasquees.filter((element) => element !== cle)
      : [...colonnesMasquees, cle])
  }

  return {
    colonnesVisibles: colonnes.filter((colonne) => !colonnesMasquees.includes(colonne.cle)),
    colonnesAffichables: colonnes.map((colonne) => ({
      cle: colonne.cle,
      libelle: colonne.libelle,
      visible: !colonnesMasquees.includes(colonne.cle),
    })),
    basculerColonne,
    reinitialiser: () => setColonnesMasquees(colonnesMasqueesParDefaut),
  }
}
