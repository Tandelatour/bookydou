// Dernières données connues, conservées sur l'appareil pour un affichage immédiat au
// lancement ; elles sont toujours rafraîchies par l'API juste après. Tout est effacé
// à la déconnexion et au changement de compte.
const prefixe = 'bookydou.memoire.'
const cleCompte = `${prefixe}compte`

function cleComplete(cle: string): string {
  return `${prefixe}donnees.${cle}`
}

function cleGroupe(groupe: string): string {
  return `${prefixe}groupe.${groupe}`
}

export function lireMemoireLocale<T>(cle: string): T | null {
  try {
    const valeur = localStorage.getItem(cleComplete(cle))
    return valeur ? JSON.parse(valeur) as T : null
  }
  catch {
    return null
  }
}

export function ecrireMemoireLocale(cle: string, donnees: unknown): void {
  try {
    localStorage.setItem(cleComplete(cle), JSON.stringify(donnees))
  }
  catch {
    // Espace de stockage plein ou refusé : l'affichage passera simplement par l'API.
  }
}

export function retirerMemoireLocale(cle: string): void {
  try {
    localStorage.removeItem(cleComplete(cle))
  }
  catch {
    // Stockage indisponible : il n'y a rien à retirer.
  }
}

// Conserve seulement les entrées les plus récentes d'un groupe (par exemple les collections ouvertes).
export function ecrireMemoireLocaleLimitee(groupe: string, cle: string, donnees: unknown, nombreMaximum: number): void {
  const clesRecentes = [cle, ...(lireMemoireLocale<string[]>(cleGroupe(groupe)) ?? []).filter(cleExistante => cleExistante !== cle)]
  for (const cleAncienne of clesRecentes.slice(nombreMaximum)) {
    retirerMemoireLocale(cleAncienne)
  }
  ecrireMemoireLocale(cleGroupe(groupe), clesRecentes.slice(0, nombreMaximum))
  ecrireMemoireLocale(cle, donnees)
}

export function viderMemoireLocale(): void {
  try {
    const clesAMemoire = Object.keys(localStorage).filter(cle => cle.startsWith(prefixe))
    for (const cle of clesAMemoire) {
      localStorage.removeItem(cle)
    }
  }
  catch {
    // Stockage indisponible : il ne contient donc aucune donnée à effacer.
  }
}

// Efface les données d'un autre compte avant de les afficher.
export function synchroniserCompteMemoireLocale(identifiantCompte: string | null): void {
  try {
    if (identifiantCompte === null) {
      viderMemoireLocale()
      return
    }
    if (localStorage.getItem(cleCompte) !== identifiantCompte) {
      viderMemoireLocale()
      localStorage.setItem(cleCompte, identifiantCompte)
    }
  }
  catch {
    // Stockage indisponible : aucune donnée n'a pu être conservée.
  }
}
