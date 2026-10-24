import type { ReactNode } from 'react'
import type { CollectionLivreDto } from '../dto/collections/CollectionDto'

export type ChampEditable = 'titre' | 'auteurTexte' | 'editeur' | 'editionNom' | 'tome' | 'datePublication' | 'note'

export type FiltresTableau = {
  auteurs: string[]
  editions: string[]
  editeurs: string[]
  genres: string[]
  tomes: string[]
  lecture: string | null
  noteMax: number | null
  noteMin: number | null
  anneeMax: number | null
  anneeMin: number | null
}

export type ActionLivre = {
  cle: string
  color?: string
  icone: ReactNode
  libelle: string
  onClick: () => void
}

export type TailleTypographieTableau = 'normale' | 'grande' | 'tres-grande'

export const taillesTypographieTableau: { taille: TailleTypographieTableau, cleLibelle: string }[] = [
  { taille: 'normale', cleLibelle: 'collectionDetail.standardTextSize' },
  { taille: 'grande', cleLibelle: 'collectionDetail.largeTextSize' },
  { taille: 'tres-grande', cleLibelle: 'collectionDetail.extraLargeTextSize' },
]

// Garde le format déjà mémorisé dans le navigateur des utilisateurs.
export type TriTableau = {
  columnAccessor: string
  direction: 'asc' | 'desc'
}

export type ColonneTableur = {
  cle: string
  libelle: string
  largeur?: string
  alignement?: 'left' | 'center' | 'right'
  triable?: boolean
  libelleMasque?: boolean
  champEditable?: ChampEditable
  rendu: (livre: CollectionLivreDto) => ReactNode
}

export type ColonneAffichable = {
  cle: string
  libelle: string
  visible: boolean
}

export type FonctionTraduction = (key: string, options?: Record<string, unknown>) => string

export const clePreferencesTableau = 'bookydou-bibliotheque-tableau'

export const champsEditables: ChampEditable[] = ['titre', 'auteurTexte', 'editeur', 'editionNom', 'tome', 'datePublication', 'note']

export const triInitial: TriTableau = { columnAccessor: 'titre', direction: 'asc' }

export const colonnesMasqueesParDefaut = ['isbn', 'note', 'genres', 'dateAjoutCollection']

// Sur téléphone, le tableau ne garde que l'essentiel pour une lecture rapide.
export const colonnesMobile = ['imageUrl', 'titre', 'lu']

export const filtresInitiaux: FiltresTableau = {
  auteurs: [],
  editions: [],
  editeurs: [],
  genres: [],
  tomes: [],
  lecture: null,
  noteMax: null,
  noteMin: null,
  anneeMax: null,
  anneeMin: null,
}
