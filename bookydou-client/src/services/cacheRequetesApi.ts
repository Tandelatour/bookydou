// Cache en mémoire uniquement : aucune réponse privée n'est persistée sur disque.
const reponses = new Map<string, { response: Response, expireA: number }>()
const chargements = new Map<string, Promise<Response>>()
const dureeCacheMs = 120_000
const nombreMaximumReponses = 60
let compteCourant: unknown = null
let generation = 0

export function invaliderCacheRequetesApi(): void {
  generation += 1
  reponses.clear()
  chargements.clear()
}

export function synchroniserCompteCache(compte: unknown): void {
  if (compteCourant === compte) return
  compteCourant = compte
  invaliderCacheRequetesApi()
}

export async function recupererReponseMemorisee(
  chemin: string,
  charger: () => Promise<Response>,
): Promise<Response> {
  const maintenant = Date.now()
  for (const [cle, entree] of reponses) {
    if (entree.expireA <= maintenant) reponses.delete(cle)
  }
  const entree = reponses.get(chemin)
  if (entree) return entree.response.clone()

  const existant = chargements.get(chemin)
  if (existant) return (await existant).clone()

  const generationChargement = generation
  const chargement = charger().then((response) => {
    // Une lecture commencée avant une modification ne doit pas rétablir l'ancien cache.
    if (response.ok && generationChargement === generation) {
      if (reponses.size >= nombreMaximumReponses) {
        const premiereCle = reponses.keys().next().value
        if (premiereCle !== undefined) reponses.delete(premiereCle)
      }
      reponses.set(chemin, { response: response.clone(), expireA: Date.now() + dureeCacheMs })
    }
    return response
  })
  chargements.set(chemin, chargement)
  try {
    return (await chargement).clone()
  }
  finally {
    if (chargements.get(chemin) === chargement) chargements.delete(chemin)
  }
}
