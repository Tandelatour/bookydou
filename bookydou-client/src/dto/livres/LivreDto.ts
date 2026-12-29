export type LivreDto = {
  livreId: number
  isbn: string | null
  titre: string
  auteurTexte: string
  description: string | null
  editeur: string | null
  editionNom: string | null
  tome: string | null
  imageUrl: string | null
  datePublication: string | null
  note: number | null
  dateCreation: string
  dateModification: string | null
  // Absent des données gardées sur l'appareil par une version précédente : la fiche est alors considérée modifiable.
  peutModifier?: boolean
}

export type CreerLivreDto = {
  isbn: string
  titre: string
  auteurTexte: string
  description: string
  editeur: string
  editionNom: string
  tome: string
  imageUrl: string
  datePublication: string
  note: number | null
}

export type CreerLivreApiDto = Omit<CreerLivreDto, 'isbn' | 'datePublication'> & {
  isbn: string | null
  datePublication: string | null
}

export type SuggestionLivreDto = Omit<CreerLivreDto, 'isbn' | 'note'> & {
  isbn: string | null
  langue: string | null
  estAjoutable: boolean
  estSecondaire?: boolean
}

export type ModifierLivreDto = Omit<CreerLivreDto, 'isbn' | 'note'>

export type RechercheLivreDto = {
  terme: string
  estAutocompletion?: boolean
}

export type ResultatRechercheLivreDto = {
  estExistant: boolean
  livre: LivreDto | null
  brouillon: SuggestionLivreDto | null
  suggestions: SuggestionLivreDto[]
  message: string | null
}
