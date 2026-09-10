export type ConnexionUtilisateurDto = {
  loginOuEmail: string
  motDePasse: string
  seSouvenirDeMoi: boolean
}

export type UtilisateurConnecteDto = {
  utilisateurId: number
  email: string
  login: string
  imageProfilUrl: string | null
  estAdministrateur: boolean
}
