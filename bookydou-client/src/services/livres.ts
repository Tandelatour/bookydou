import { invaliderCacheRequetesApi } from './cacheRequetesApi'
import { invaliderCacheCollections } from './collections'
import type {
  CreerLivreApiDto,
  LivreDto,
  ModifierLivreDto,
  RechercheLivreDto,
  ResultatRechercheLivreDto,
  SuggestionLivreDto,
} from '../dto/livres/LivreDto'
import { convertirDatePublicationPourApi } from '../utils/livres'
import {
  estCorpsErreurApi,
  envoyerRequeteApi,
  extraireMessageErreurApi,
  lireCorpsJson,
  type CorpsErreurApi,
} from './api'

export class ErreurLivresApi extends Error {
  readonly codeStatut: number | null

  constructor(message: string, codeStatut: number | null = null) {
    super(message)
    this.name = 'ErreurLivresApi'
    this.codeStatut = codeStatut
  }
}

const dureeCacheLivresMs = 120_000
const cacheLivres = new Map<number, { donnees: LivreDto, expireA: number }>()
const chargementsLivres = new Map<number, Promise<LivreDto>>()

export function invaliderCacheLivre(livreId: number): void {
  cacheLivres.delete(livreId)
  chargementsLivres.delete(livreId)
  invaliderCacheRequetesApi()
}

// La version renvoyée remplace l'ancienne : la fiche rouverte affiche la modification,
// et les collections, qui montrent aussi ce livre, se rechargent à leur prochaine ouverture.
function memoriserLivreModifie(livre: LivreDto): void {
  cacheLivres.set(livre.livreId, { donnees: livre, expireA: Date.now() + dureeCacheLivresMs })
  invaliderCacheCollections()
}

function estErreurAnnulation(erreur: unknown) {
  return erreur instanceof Error && erreur.name === 'AbortError'
}

function normaliserLivre(livre: LivreDto): LivreDto {
  return {
    ...livre,
    tome: livre.tome ?? null,
  }
}

function normaliserSuggestionLivre(livre: SuggestionLivreDto): SuggestionLivreDto {
  return {
    ...livre,
    isbn: livre.isbn ?? null,
    langue: livre.langue ?? null,
    estAjoutable: Boolean(livre.estAjoutable),
    description: livre.description ?? '',
    editeur: livre.editeur ?? '',
    editionNom: livre.editionNom ?? '',
    tome: livre.tome ?? '',
    imageUrl: livre.imageUrl ?? '',
    datePublication: livre.datePublication ?? '',
  }
}

function normaliserResultatRecherche(resultat: ResultatRechercheLivreDto): ResultatRechercheLivreDto {
  return {
    ...resultat,
    livre: resultat.livre ? normaliserLivre(resultat.livre) : null,
    brouillon: resultat.brouillon ? normaliserSuggestionLivre(resultat.brouillon) : null,
    suggestions: resultat.suggestions.map(normaliserSuggestionLivre),
  }
}

export async function recupererLivre(livreId: number): Promise<LivreDto> {
  const livreEnCache = cacheLivres.get(livreId)
  if (livreEnCache && livreEnCache.expireA > Date.now()) {
    return livreEnCache.donnees
  }
  cacheLivres.delete(livreId)

  const chargementExistant = chargementsLivres.get(livreId)
  if (chargementExistant) {
    return chargementExistant
  }

  const chargement = chargerLivre(livreId)
  chargementsLivres.set(livreId, chargement)
  void chargement.then(
    () => chargementsLivres.delete(livreId),
    () => chargementsLivres.delete(livreId),
  )
  return chargement
}

async function chargerLivre(livreId: number): Promise<LivreDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/livres/${livreId}`)
  }
  catch {
    throw new ErreurLivresApi('Impossible de charger le livre.')
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    const livre = normaliserLivre(corps)
    cacheLivres.set(livreId, { donnees: livre, expireA: Date.now() + dureeCacheLivresMs })
    return livre
  }

  throw new ErreurLivresApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, 'Impossible de charger le livre.'),
    response.status,
  )
}

export async function creerLivre(donnees: CreerLivreApiDto): Promise<LivreDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/livres', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurLivresApi('Impossible de créer le livre.')
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    const livre = normaliserLivre(corps)
    return livre
  }

  throw new ErreurLivresApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, 'Impossible de créer le livre.'),
    response.status,
  )
}

export async function modifierLivre(
  livreId: number,
  donnees: ModifierLivreDto,
): Promise<LivreDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/livres/${livreId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...donnees, datePublication: convertirDatePublicationPourApi(donnees.datePublication) }),
    })
  }
  catch {
    throw new ErreurLivresApi('Impossible de mettre à jour le livre.')
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    const livre = normaliserLivre(corps)
    memoriserLivreModifie(livre)
    return livre
  }

  throw new ErreurLivresApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, 'Impossible de mettre à jour le livre.'),
    response.status,
  )
}

// La note est personnelle : elle peut être donnée même quand la fiche n'est pas modifiable.
export async function noterLivre(livreId: number, note: number | null): Promise<LivreDto> {
  const messageParDefaut = "Impossible d'enregistrer la note."
  let response: Response

  try {
    response = await envoyerRequeteApi(`/livres/${livreId}/note`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ note }),
    })
  }
  catch {
    throw new ErreurLivresApi(messageParDefaut)
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    const livre = normaliserLivre(corps)
    memoriserLivreModifie(livre)
    return livre
  }

  throw new ErreurLivresApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, messageParDefaut),
    response.status,
  )
}

export async function televerserImageCouverture(
  livreId: number,
  image: File,
): Promise<LivreDto> {
  const donnees = new FormData()
  donnees.append('image', image)

  let response: Response

  try {
    response = await envoyerRequeteApi(`/livres/${livreId}/image`, {
      method: 'POST',
      body: donnees,
    })
  }
  catch {
    throw new ErreurLivresApi("Impossible d'enregistrer la couverture du livre.")
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    const livre = normaliserLivre(corps)
    memoriserLivreModifie(livre)
    return livre
  }

  throw new ErreurLivresApi(
    extraireMessageErreurApi(
      estCorpsErreurApi(corps) ? corps : null,
      "Impossible d'enregistrer la couverture du livre.",
    ),
    response.status,
  )
}

export async function rechercherLivre(
  donnees: RechercheLivreDto,
  signal?: AbortSignal,
): Promise<ResultatRechercheLivreDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/livres/recherche', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
      signal,
    })
  }
  catch (erreur) {
    if (estErreurAnnulation(erreur)) {
      throw erreur
    }

    throw new ErreurLivresApi("Impossible d'effectuer la recherche de livre.")
  }

  const corps = await lireCorpsJson<ResultatRechercheLivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'estExistant' in corps) {
    return normaliserResultatRecherche(corps)
  }

  throw new ErreurLivresApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible d'effectuer la recherche de livre."),
    response.status,
  )
}
