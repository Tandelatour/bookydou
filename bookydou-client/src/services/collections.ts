import { invaliderCacheRequetesApi } from './cacheRequetesApi'
import {
  ecrireMemoireLocale,
  ecrireMemoireLocaleLimitee,
  lireMemoireLocale,
  retirerMemoireLocale,
} from './memoireLocale'
import type {
  AjouterLivreDansCollectionDto,
  CollectionDetailDto,
  CollectionDto,
  CreerCollectionDto,
  MettreAJourLectureLivresCollectionDto,
  MettreAJourLectureCollectionDto,
  RetirerLivresCollectionDto,
  InvitationCollectionDto,
  InvitationCollectionGestionDto,
  InviterUtilisateurCollectionDto,
  CollectionMembreDto,
} from '../dto/collections/CollectionDto'
import type { CreerLivreApiDto } from '../dto/livres/LivreDto'
import {
  estCorpsErreurApi,
  envoyerRequeteApi,
  envoyerRequeteApiAvecCorps,
  extraireMessageErreurApi,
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

const dureeCacheDetailsMs = 120_000
const nombreCollectionsMemoriseesSurAppareil = 5
const cleMemoireCollections = 'collections'
let cacheCollections: CollectionDto[] | null = null
const cacheDetails = new Map<number, { donnees: CollectionDetailDto, expireA: number }>()
const chargementsDetails = new Map<number, Promise<CollectionDetailDto>>()

function cleMemoireCollection(collectionId: number): string {
  return `collection.${collectionId}`
}

export function invaliderCacheCollections(): void {
  cacheCollections = null
  cacheDetails.clear()
  chargementsDetails.clear()
  invaliderCacheRequetesApi()
}

// Pour un premier affichage : la mémoire courante, sinon la dernière version
// conservée sur l'appareil. La vue doit ensuite recharger depuis l'API.
export function obtenirCollectionsEnCache(): CollectionDto[] | null {
  return cacheCollections ?? lireMemoireLocale<CollectionDto[]>(cleMemoireCollections)
}

export function obtenirCollectionEnCache(collectionId: number): CollectionDetailDto | null {
  return lireDetailRecent(collectionId) ?? lireMemoireLocale<CollectionDetailDto>(cleMemoireCollection(collectionId))
}

function lireDetailRecent(collectionId: number): CollectionDetailDto | null {
  const detailEnCache = cacheDetails.get(collectionId)

  if (!detailEnCache) {
    return null
  }

  if (detailEnCache.expireA > Date.now()) {
    return detailEnCache.donnees
  }

  cacheDetails.delete(collectionId)
  return null
}

export function invaliderCacheCollection(collectionId: number): void {
  cacheDetails.delete(collectionId)
  chargementsDetails.delete(collectionId)
  invaliderCacheCollections()
}

function oublierCollection(collectionId: number): void {
  invaliderCacheCollection(collectionId)
  retirerMemoireLocale(cleMemoireCollection(collectionId))
}

function memoriserCollectionDetail(collection: CollectionDetailDto): CollectionDetailDto {
  cacheDetails.set(collection.collectionId, {
    donnees: collection,
    expireA: Date.now() + dureeCacheDetailsMs,
  })
  ecrireMemoireLocaleLimitee(
    cleMemoireCollections,
    cleMemoireCollection(collection.collectionId),
    collection,
    nombreCollectionsMemoriseesSurAppareil,
  )
  return collection
}

// Une modification renvoie la collection à jour : elle remplace directement l'ancienne
// version, ce qui évite un rechargement au prochain affichage.
function remplacerCollectionApresModification(corps: CollectionDetailDto): CollectionDetailDto {
  invaliderCacheCollections()
  return memoriserCollectionDetail(normaliserCollectionDetail(corps))
}

async function executerPartage<T>(chemin: string, options: RequestInit, message: string): Promise<T> {
  let resultat: { response: Response, corps: T | CorpsErreurApi | null }
  try {
    resultat = await envoyerRequeteApiAvecCorps<T | CorpsErreurApi>(chemin, options)
  }
  catch { throw new ErreurCollectionsApi(message) }
  if (resultat.response.ok) return resultat.corps as T
  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(resultat.corps) ? resultat.corps : null, message),
    resultat.response.status,
  )
}

export function listerInvitationsCollections(): Promise<InvitationCollectionDto[]> {
  return executerPartage('/collections/invitations', {}, 'Impossible d’afficher les invitations.')
}

export function traiterInvitationCollection(invitationId: number, accepter: boolean): Promise<void> {
  return executerPartage(`/collections/invitations/${invitationId}/${accepter ? 'accepter' : 'refuser'}`, { method: 'POST' }, 'Impossible de traiter l’invitation.')
}

export function inviterUtilisateurCollection(collectionId: number, donnees: InviterUtilisateurCollectionDto): Promise<InvitationCollectionDto> {
  return executerPartage(`/collections/${collectionId}/partage/invitations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(donnees) }, 'Impossible d’envoyer l’invitation.')
}

export async function quitterCollectionPartagee(collectionId: number): Promise<void> {
  await executerPartage(`/collections/${collectionId}/partage/quitter`, { method: 'POST' }, 'Impossible de quitter la collection.')
  oublierCollection(collectionId)
}

export function modifierMembreCollection(collectionId: number, utilisateurId: number, role: InviterUtilisateurCollectionDto['role']): Promise<CollectionMembreDto> {
  return executerPartage(`/collections/${collectionId}/partage/membres/${utilisateurId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) }, 'Impossible de modifier les droits.')
}

export function retirerMembreCollection(collectionId: number, utilisateurId: number): Promise<void> {
  return executerPartage(`/collections/${collectionId}/partage/membres/${utilisateurId}`, { method: 'DELETE' }, 'Impossible de retirer le membre.')
}

export function listerMembresCollection(collectionId: number): Promise<CollectionMembreDto[]> {
  return executerPartage(`/collections/${collectionId}/partage/membres`, {}, 'Impossible d’afficher les membres.')
}

export function listerInvitationsEnvoyeesCollection(collectionId: number): Promise<InvitationCollectionGestionDto[]> {
  return executerPartage(`/collections/${collectionId}/partage/invitations`, {}, 'Impossible d’afficher les invitations.')
}

export function annulerInvitationCollection(collectionId: number, invitationId: number): Promise<void> {
  return executerPartage(`/collections/${collectionId}/partage/invitations/${invitationId}`, { method: 'DELETE' }, 'Impossible d’annuler l’invitation.')
}

function normaliserLivreCollection(livre: CollectionDetailDto['livres'][number]): CollectionDetailDto['livres'][number] {
  return {
    ...livre,
    tome: livre.tome ?? null,
  }
}

function normaliserCollectionDetail(collection: CollectionDetailDto): CollectionDetailDto {
  return {
    ...collection,
    livres: collection.livres.map(normaliserLivreCollection),
  }
}

export function listerCollections(): Promise<CollectionDto[]> {
  if (cacheCollections) {
    return Promise.resolve(cacheCollections)
  }

  return chargerCollections()
}

async function chargerCollections(): Promise<CollectionDto[]> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/collections')
  }
  catch {
    throw new ErreurCollectionsApi("Impossible d'afficher les collections.")
  }

  const corps = await lireCorpsJson<CollectionDto[] | CorpsErreurApi>(response)

  if (response.ok && Array.isArray(corps)) {
    cacheCollections = corps
    ecrireMemoireLocale(cleMemoireCollections, corps)
    return cacheCollections
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(
      Array.isArray(corps) ? null : corps,
      "Impossible d'afficher les collections.",
    ),
    response.status,
  )
}

export async function listerCollectionsPartageables(): Promise<CollectionDto[]> {
  const collections = await listerCollections()
  return collections.filter(collection => collection.role === 'Gestion')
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
    return normaliserCollectionDetail(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(
      estCorpsErreurApi(corps) ? corps : null,
      "Impossible de charger la collection par défaut.",
    ),
    response.status,
  )
}

export function recupererCollection(collectionId: number): Promise<CollectionDetailDto> {
  const detailEnCache = lireDetailRecent(collectionId)
  if (detailEnCache) return Promise.resolve(detailEnCache)

  const chargementExistant = chargementsDetails.get(collectionId)
  if (chargementExistant) return chargementExistant

  const chargement = chargerCollection(collectionId).then(memoriserCollectionDetail)
  chargementsDetails.set(collectionId, chargement)
  void chargement.then(
    () => chargementsDetails.delete(collectionId),
    () => chargementsDetails.delete(collectionId),
  )
  return chargement
}

async function chargerCollection(collectionId: number): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}`)
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de charger la collection.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return normaliserCollectionDetail(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de charger la collection."),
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
    invaliderCacheCollections()
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de créer la collection."),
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
    invaliderCacheCollections()
    invaliderCacheCollection(collectionId)
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour la collection."),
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
    invaliderCacheCollections()
    return corps
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(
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
    oublierCollection(collectionId)
    return
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(corps, "Impossible de supprimer la collection."),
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
    return remplacerCollectionApresModification(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible d'ajouter le livre à la collection."),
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
    return remplacerCollectionApresModification(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour l'état de lecture."),
    response.status,
  )
}

export async function mettreEtatLectureLivresCollection(
  collectionId: number,
  donnees: MettreAJourLectureLivresCollectionDto,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/livres/lecture`, {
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
    return remplacerCollectionApresModification(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour l'état de lecture."),
    response.status,
  )
}

export async function retirerLivreDeCollection(
  collectionId: number,
  livreId: number,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/livres/${livreId}`, {
      method: 'DELETE',
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de retirer le livre de la collection.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return remplacerCollectionApresModification(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de retirer le livre de la collection."),
    response.status,
  )
}

export async function retirerLivresDeCollection(
  collectionId: number,
  donnees: RetirerLivresCollectionDto,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/livres/retrait`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurCollectionsApi("Impossible de retirer les livres de la collection.")
  }

  const corps = await lireCorpsJson<CollectionDetailDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'collectionId' in corps) {
    return remplacerCollectionApresModification(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de retirer les livres de la collection."),
    response.status,
  )
}

export async function creerOuAjouterLivreDansCollection(
  collectionId: number,
  donnees: CreerLivreApiDto,
): Promise<CollectionDetailDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi(`/collections/${collectionId}/livres/creation-ou-ajout`, {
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
    return remplacerCollectionApresModification(corps)
  }

  throw new ErreurCollectionsApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible d'ajouter le livre à la collection."),
    response.status,
  )
}

export async function ajouterLivresDansCollection(
  collectionId: number,
  livres: CreerLivreApiDto[],
): Promise<CollectionDetailDto> {
  const corps = await executerPartage<CollectionDetailDto>(`/collections/${collectionId}/livres/ajout-groupe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ livres }),
  }, "Impossible d'ajouter les livres à la collection.")

  return remplacerCollectionApresModification(corps)
}
