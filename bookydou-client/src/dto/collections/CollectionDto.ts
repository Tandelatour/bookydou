export type CollectionLivreDto = {
  livreId: number
  isbn: string
  titre: string
  auteurTexte: string
  editeur: string | null
  editionNom: string | null
  datePublication: string | null
  imageUrl: string | null
  lu: boolean
}

export type CollectionDto = {
  collectionId: number
  nom: string
  description: string | null
  dateCreation: string
  dateModification: string | null
  estParDefaut: boolean
  nombreLivres: number
  nombreLivresLus: number
}

export type CollectionDetailDto = {
  collectionId: number
  nom: string
  description: string | null
  dateCreation: string
  dateModification: string | null
  estParDefaut: boolean
  livres: CollectionLivreDto[]
}

export type CreerCollectionDto = {
  nom: string
  description: string
}

export type AjouterLivreDansCollectionDto = {
  livreId: number
}

export type MettreAJourLectureCollectionDto = {
  lu: boolean
}
