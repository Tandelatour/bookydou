export type ConnexionUtilisateurDto = {
  loginOuEmail: string
  motDePasse: string
}

export type UtilisateurConnecteDto = {
  utilisateurId: number
  email: string
  login: string
  imageProfilUrl: string | null
}
