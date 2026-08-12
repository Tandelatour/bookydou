import type {
  CreerLivreDto,
  LivreDto,
  ModifierLivreDto,
  RechercheLivreDto,
  ResultatRechercheLivreDto,
} from '../dto/livres/LivreDto'
import {
  envoyerRequeteApi,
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

function estErreurAnnulation(erreur: unknown) {
  return erreur instanceof Error && erreur.name === 'AbortError'
}

function extraireMessageErreur(
  corpsErreur: CorpsErreurApi | null,
  messageParDefaut: string,
): string {
  return corpsErreur?.message ?? corpsErreur?.detail ?? corpsErreur?.title ?? messageParDefaut
}

function estCorpsErreurApi(corps: unknown): corps is CorpsErreurApi {
  return typeof corps === 'object' && corps !== null && (
    'message' in corps || 'detail' in corps || 'title' in corps || 'errors' in corps
  )
}

export async function recupererLivre(livreId: number): Promise<LivreDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/livres/${livreId}`)
  }
  catch {
    throw new ErreurLivresApi('Impossible de charger le livre.')
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    return corps
  }

  throw new ErreurLivresApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, 'Impossible de charger le livre.'),
    response.status,
  )
}

export async function creerLivre(donnees: CreerLivreDto): Promise<LivreDto> {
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
    return corps
  }

  throw new ErreurLivresApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, 'Impossible de créer le livre.'),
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
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurLivresApi('Impossible de mettre à jour le livre.')
  }

  const corps = await lireCorpsJson<LivreDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'livreId' in corps) {
    return corps
  }

  throw new ErreurLivresApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, 'Impossible de mettre à jour le livre.'),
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
    return corps
  }

  throw new ErreurLivresApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible d'effectuer la recherche de livre."),
    response.status,
  )
}
