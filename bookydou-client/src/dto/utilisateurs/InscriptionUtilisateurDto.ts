export type InscriptionUtilisateurDto = {
  email: string
  login: string
  motDePasse: string
  confirmerMotDePasse: string
}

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
