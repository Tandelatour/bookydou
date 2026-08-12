export type UtilisateurDto = {
  utilisateurId: number
  email: string
  login: string
  nom: string | null
  prenom: string | null
  imageProfilUrl: string | null
  dateCreation: string
  dateModification: string | null
  dateSuppression: string | null
}

export type ModifierUtilisateurDto = {
  email: string
  login: string
  nom: string
  prenom: string
}

export type ChangerMotDePasseUtilisateurDto = {
  motDePasseActuel: string
  nouveauMotDePasse: string
  confirmerNouveauMotDePasse: string
}
