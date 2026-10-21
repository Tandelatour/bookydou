import { authentificationFirebase } from './firebase'
import type { CollectionDetailDto } from '../dto/collections/CollectionDto'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'

type EnregistrementCollectionHorsConnexion = {
  identifiantCompte: string
  collection: CollectionDetailDto
  couvertures: Record<number, Blob>
  enregistreLe: string
}

export type CollectionHorsConnexion = Pick<EnregistrementCollectionHorsConnexion, 'collection' | 'enregistreLe'>

type EnregistrementUtilisateurHorsConnexion = {
  identifiantCompte: string
  utilisateur: UtilisateurConnecteDto
}

const nomBase = 'bookydou-hors-connexion'
const nomMagasin = 'collections'
const nomMagasinUtilisateurs = 'utilisateurs'
const versionBase = 2

function ouvrirBase(): Promise<IDBDatabase> {
  return new Promise((resoudre, rejeter) => {
    const requete = indexedDB.open(nomBase, versionBase)

    requete.onupgradeneeded = () => {
      if (!requete.result.objectStoreNames.contains(nomMagasin)) {
        requete.result.createObjectStore(nomMagasin, { keyPath: 'identifiantCompte' })
      }
      if (!requete.result.objectStoreNames.contains(nomMagasinUtilisateurs)) {
        requete.result.createObjectStore(nomMagasinUtilisateurs, { keyPath: 'identifiantCompte' })
      }
    }
    requete.onsuccess = () => resoudre(requete.result)
    requete.onerror = () => rejeter(requete.error)
  })
}

async function lireCouvertures(collection: CollectionDetailDto): Promise<Record<number, Blob>> {
  const couvertures: Record<number, Blob> = {}

  await Promise.all(collection.livres.map(async (livre) => {
    if (!livre.imageUrl) return

    try {
      const reponse = await fetch(livre.imageUrl, { credentials: 'include' })
      if (!reponse.ok) return

      const couverture = await reponse.blob()
      if (couverture.size > 0) couvertures[livre.livreId] = couverture
    }
    catch {
      // Le cache PWA peut encore fournir les couvertures que le navigateur ne laisse pas lire.
    }
  }))

  return couvertures
}

function appliquerCouverturesLocales(collection: CollectionDetailDto, couvertures: Record<number, Blob>): CollectionDetailDto {
  return {
    ...collection,
    livres: collection.livres.map((livre) => {
      const couverture = couvertures[livre.livreId]
      return couverture ? { ...livre, imageUrl: URL.createObjectURL(couverture) } : livre
    }),
  }
}

export async function enregistrerDerniereCollectionHorsConnexion(collection: CollectionDetailDto): Promise<void> {
  const identifiantCompte = authentificationFirebase.currentUser?.uid
  if (!identifiantCompte || !('indexedDB' in window)) return

  try {
    const couvertures = await lireCouvertures(collection)
    const base = await ouvrirBase()
    const transaction = base.transaction(nomMagasin, 'readwrite')
    transaction.objectStore(nomMagasin).put({
      identifiantCompte,
      collection,
      couvertures,
      enregistreLe: new Date().toISOString(),
    } satisfies EnregistrementCollectionHorsConnexion)
    await new Promise<void>((resoudre, rejeter) => {
      transaction.oncomplete = () => resoudre()
      transaction.onerror = () => rejeter(transaction.error)
      transaction.onabort = () => rejeter(transaction.error)
    })
    base.close()
  }
  catch {
    // Le stockage local est optionnel : une erreur de quota ne bloque jamais la bibliothèque en ligne.
  }
}

export async function recupererDerniereCollectionHorsConnexion(): Promise<CollectionHorsConnexion | null> {
  const identifiantCompte = authentificationFirebase.currentUser?.uid
  if (!identifiantCompte || !('indexedDB' in window)) return null

  try {
    const base = await ouvrirBase()
    const transaction = base.transaction(nomMagasin, 'readonly')
    const requete = transaction.objectStore(nomMagasin).get(identifiantCompte)
    const enregistrement = await new Promise<EnregistrementCollectionHorsConnexion | undefined>((resoudre, rejeter) => {
      requete.onsuccess = () => resoudre(requete.result)
      requete.onerror = () => rejeter(requete.error)
    })
    base.close()

    if (!enregistrement) return null
    return {
      collection: appliquerCouverturesLocales(enregistrement.collection, enregistrement.couvertures),
      enregistreLe: enregistrement.enregistreLe,
    }
  }
  catch {
    return null
  }
}

export async function enregistrerUtilisateurHorsConnexion(utilisateur: UtilisateurConnecteDto): Promise<void> {
  const identifiantCompte = authentificationFirebase.currentUser?.uid
  if (!identifiantCompte || !('indexedDB' in window)) return

  try {
    const base = await ouvrirBase()
    const transaction = base.transaction(nomMagasinUtilisateurs, 'readwrite')
    transaction.objectStore(nomMagasinUtilisateurs).put({ identifiantCompte, utilisateur } satisfies EnregistrementUtilisateurHorsConnexion)
    await new Promise<void>((resoudre, rejeter) => {
      transaction.oncomplete = () => resoudre()
      transaction.onerror = () => rejeter(transaction.error)
      transaction.onabort = () => rejeter(transaction.error)
    })
    base.close()
  }
  catch {
    // Le stockage local est optionnel : il ne doit pas bloquer une connexion en ligne.
  }
}

export async function recupererUtilisateurHorsConnexion(): Promise<UtilisateurConnecteDto | null> {
  const identifiantCompte = authentificationFirebase.currentUser?.uid
  if (!identifiantCompte || !('indexedDB' in window)) return null

  try {
    const base = await ouvrirBase()
    const transaction = base.transaction(nomMagasinUtilisateurs, 'readonly')
    const requete = transaction.objectStore(nomMagasinUtilisateurs).get(identifiantCompte)
    const enregistrement = await new Promise<EnregistrementUtilisateurHorsConnexion | undefined>((resoudre, rejeter) => {
      requete.onsuccess = () => resoudre(requete.result)
      requete.onerror = () => rejeter(requete.error)
    })
    base.close()
    return enregistrement?.utilisateur ?? null
  }
  catch {
    return null
  }
}
