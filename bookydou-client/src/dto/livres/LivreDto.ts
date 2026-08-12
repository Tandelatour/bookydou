export type LivreDto = {
  livreId: number
  isbn: string
  titre: string
  auteurTexte: string
  description: string | null
  editeur: string | null
  editionNom: string | null
  imageUrl: string | null
  datePublication: string | null
  note: number | null
  dateCreation: string
  dateModification: string | null
}

export type CreerLivreDto = {
  isbn: string
  titre: string
  auteurTexte: string
  description: string
  editeur: string
  editionNom: string
  imageUrl: string
  datePublication: string
  note: number | null
}

export type ModifierLivreDto = Omit<CreerLivreDto, 'isbn'>

export type RechercheLivreDto = {
  terme: string
}

export type ResultatRechercheLivreDto = {
  estExistant: boolean
  livre: LivreDto | null
  brouillon: CreerLivreDto | null
  suggestions: CreerLivreDto[]
  message: string | null
}
