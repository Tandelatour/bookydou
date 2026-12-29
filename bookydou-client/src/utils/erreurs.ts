export function messageDepuisErreur(erreur: unknown, messageParDefaut: string) {
  return erreur instanceof Error ? erreur.message : messageParDefaut
}
