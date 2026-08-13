import type {
  AjouterLivreDansCollectionDto,
  CollectionDetailDto,
  CollectionDto,
  CreerCollectionDto,
  MettreAJourLectureCollectionDto,
} from '../dto/collections/CollectionDto'
import {
  envoyerRequeteApi,
  lireCorpsJson,
  type CorpsErreurApi,
} from './api'

export class ErreurCollectionsApi extends Error {
  readonly codeStatut: number | null

  constructor(message: string, codeStatut: number | null = null) {
    super(message)
    this.name = 'ErreurCollectionsApi'
    this.codeStatut = codeStatut
  }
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

export async function listerCollections(): Promise<CollectionDto[]> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/collections')
  }
  catch {
    throw new ErreurCollectionsApi("Impossible d'afficher les collections.")
  }

  const corps = await lireCorpsJson<CollectionDto[] | CorpsErreurApi>(response)

  if (response.ok && Array.isArray(corps)) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(
      Array.isArray(corps) ? null : corps,
      "Impossible d'afficher les collections.",
    ),
    response.status,
  )
}

export async function recupererCollectionParDefaut(): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/collections/defaut')
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de charger la collection par défaut.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(
      estCorpsErreurApi(corps) ? corps : null,
      "Impossible de charger la collection par défaut.",
    ),
    response.status,
  )
}

export async function recupererCollection(collectionId: number): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}`)
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de charger la collection.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de charger la collection."),
    response.status,
  )
}

export async function creerCollection(donnees: CreerCollectionDto): Promise<CollectionDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/collections', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de créer la collection.")
  }

  const corps = await lireCorpsJson<CollectionDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de créer la collection."),
    response.status,
  )
}

export async function modifierCollection(
  collectionId: number,
  donnees: CreerCollectionDto,
): Promise<CollectionDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de mettre à jour la collection.")
  }

  const corps = await lireCorpsJson<CollectionDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour la collection."),
    response.status,
  )
}

export async function definirCollectionParDefaut(collectionId: number): Promise<CollectionDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/defaut`, {
      method: 'PUT',
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de définir la collection par défaut.")
  }

  const corps = await lireCorpsJson<CollectionDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(
      estCorpsErreurApi(corps) ? corps : null,
      "Impossible de définir la collection par défaut.",
    ),
    response.status,
  )
}

export async function supprimerCollection(collectionId: number): Promise<void> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}`, {
      method: 'DELETE',
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de supprimer la collection.")
  }

  if (response.ok) {
    return
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  throw new ErreurCollectionsApi(
    extraireMessageErreur(corps, "Impossible de supprimer la collection."),
    response.status,
  )
}

export async function ajouterLivreDansCollection(
  collectionId: number,
  donnees: AjouterLivreDansCollectionDto,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/livres`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible d'ajouter le livre à la collection.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible d'ajouter le livre à la collection."),
    response.status,
  )
}

export async function mettreEtatLectureCollection(
  collectionId: number,
  livreId: number,
  donnees: MettreAJourLectureCollectionDto,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/livres/${livreId}/lecture`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de mettre à jour l'état de lecture.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour l'état de lecture."),
    response.status,
  )
}

export async function marquerTouteCollectionCommeLue(
  collectionId: number,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/lecture/tout-lu`, {
      method: 'POST',
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de marquer la collection comme lue.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de marquer la collection comme lue."),
    response.status,
  )
}
