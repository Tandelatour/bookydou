export type TableauDeBordAdministrationDto = {
  nombreUtilisateurs: number
  nombreLivres: number
  derniersUtilisateurs: UtilisateurRecentAdministrationDto[]
  derniersLivres: LivreRecentAdministrationDto[]
}

export type UtilisateurRecentAdministrationDto = {
  login: string
  email: string
  dateInscription: string
}

export type LivreRecentAdministrationDto = {
  titre: string
  auteur: string
  isbn: string | null
  dateAjout: string
}
