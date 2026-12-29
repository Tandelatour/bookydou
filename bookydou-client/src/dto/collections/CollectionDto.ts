export type CollectionLivreDto = {
  livreId: number
  isbn: string | null
  titre: string
  auteurTexte: string
  description: string | null
  editeur: string | null
  editionNom: string | null
  tome: string | null
  datePublication: string | null
  imageUrl: string | null
  note: number | null
  genres: string[]
  dateCreationLivre: string
  dateAjoutCollection: string
  dateModificationLecture: string | null
  lu: boolean
  // Absent des données gardées sur l'appareil par une version précédente : la fiche est alors considérée modifiable.
  peutModifier?: boolean
}

export type CollectionDto = {
  collectionId: number
  nom: string
  description: string | null
  dateCreation: string
  dateModification: string | null
  estParDefaut: boolean
  estProprietaire: boolean
  proprietaireLogin: string
  role: 'Lecture' | 'Enrichissement' | 'Gestion'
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
  estProprietaire: boolean
  proprietaireLogin: string
  role: 'Lecture' | 'Enrichissement' | 'Gestion'
  membres: CollectionMembreDto[]
  livres: CollectionLivreDto[]
}

export type CollectionMembreDto = {
  utilisateurId: number
  login: string
  prenom: string | null
  nom: string | null
  role: 'Lecture' | 'Enrichissement' | 'Gestion'
  estProprietaire: boolean
}

export type InvitationCollectionDto = {
  invitationCollectionId: number
  collectionId: number
  nomCollection: string
  loginInviteur: string
  role: 'Lecture' | 'Enrichissement' | 'Gestion'
  dateExpiration: string
}

export type InvitationCollectionGestionDto = {
  invitationCollectionId: number
  collectionId: number
  loginInvite: string
  role: 'Lecture' | 'Enrichissement' | 'Gestion'
  dateExpiration: string
}

export type InviterUtilisateurCollectionDto = {
  login: string
  role: 'Lecture' | 'Enrichissement' | 'Gestion'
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

export type MettreAJourLectureLivresCollectionDto = {
  livreIds: number[]
  lu: boolean
}

export type RetirerLivresCollectionDto = {
  livreIds: number[]
}
