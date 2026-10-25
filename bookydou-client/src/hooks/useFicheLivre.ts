import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionDetailDto, CollectionDto } from '../dto/collections/CollectionDto'
import type { LivreDto, ModifierLivreDto } from '../dto/livres/LivreDto'
import {
  ajouterLivreDansCollection,
  ErreurCollectionsApi,
  invaliderCacheCollections,
  listerCollections,
  mettreEtatLectureCollection,
  obtenirCollectionEnCache,
  obtenirCollectionsEnCache,
  recupererCollection,
  retirerLivreDeCollection,
} from '../services/collections'
import { ErreurLivresApi, modifierLivre, recupererLivre } from '../services/livres'
import { useSessionUtilisateur } from './useSessionUtilisateur'

// Champs communs au livre seul et au livre d'une collection : la fiche peut
// s'afficher tout de suite à partir de la collection déjà chargée.
export type LivreAffiche = Pick<LivreDto,
  'livreId' | 'isbn' | 'titre' | 'auteurTexte' | 'description' | 'editeur'
  | 'editionNom' | 'tome' | 'imageUrl' | 'datePublication' | 'note'>

function trouverLivre(collection: CollectionDetailDto | null, livreId: number) {
  return collection?.livres.find(livre => livre.livreId === livreId) ?? null
}

function construireModificationNote(livre: LivreAffiche, note: number | null): ModifierLivreDto {
  return {
    titre: livre.titre,
    auteurTexte: livre.auteurTexte,
    description: livre.description ?? '',
    editeur: livre.editeur ?? '',
    editionNom: livre.editionNom ?? '',
    tome: livre.tome ?? '',
    imageUrl: livre.imageUrl ?? '',
    datePublication: livre.datePublication ?? '',
    note,
  }
}

function estErreurApi(erreur: unknown): erreur is ErreurCollectionsApi | ErreurLivresApi {
  return erreur instanceof ErreurCollectionsApi || erreur instanceof ErreurLivresApi
}

export function useFicheLivre(livreId: number, collectionId: number | null) {
  const { t } = useTranslation()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [collectionInitiale] = useState(() => (collectionId ? obtenirCollectionEnCache(collectionId) : null))
  const [collection, setCollection] = useState(collectionInitiale)
  const [livre, setLivre] = useState<LivreAffiche | null>(() => trouverLivre(collectionInitiale, livreId))
  const [collections, setCollections] = useState<CollectionDto[]>(() => obtenirCollectionsEnCache() ?? [])
  const [chargement, setChargement] = useState(() => trouverLivre(collectionInitiale, livreId) === null)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [messageSucces, setMessageSucces] = useState<string | null>(null)

  const signalerErreur = useCallback(async (erreur: unknown, messageParDefaut: string) => {
    if (estErreurApi(erreur) && erreur.codeStatut === 401) {
      await actualiserUtilisateurConnecte()
      return
    }
    setMessageErreur(estErreurApi(erreur) ? erreur.message : messageParDefaut)
  }, [actualiserUtilisateurConnecte])

  useEffect(() => {
    let annule = false

    async function charger() {
      setMessageErreur(null)
      try {
        // La collection et la liste ne sont que du contexte : leur échec n'empêche pas d'afficher le livre.
        const [livreCharge, collectionChargee, collectionsChargees] = await Promise.all([
          recupererLivre(livreId),
          collectionId ? recupererCollection(collectionId).catch(() => null) : Promise.resolve(null),
          listerCollections().catch(() => null),
        ])
        if (annule) return
        setLivre(livreCharge)
        if (collectionChargee) setCollection(collectionChargee)
        if (collectionsChargees) setCollections(collectionsChargees)
      }
      catch (erreur) {
        if (!annule) await signalerErreur(erreur, t('bookDetail.loadError'))
      }
      finally {
        if (!annule) setChargement(false)
      }
    }

    void charger()
    return () => {
      annule = true
    }
  }, [collectionId, livreId, signalerErreur, t])

  async function changerLecture(lu: boolean) {
    if (!collectionId || !collection) return
    const collectionPrecedente = collection
    setCollection({
      ...collection,
      livres: collection.livres.map(element => (element.livreId === livreId ? { ...element, lu } : element)),
    })

    try {
      setCollection(await mettreEtatLectureCollection(collectionId, livreId, { lu }))
    }
    catch (erreur) {
      setCollection(collectionPrecedente)
      await signalerErreur(erreur, t('collectionDetail.readError'))
    }
  }

  async function noter(note: number | null) {
    if (!livre) return
    const livrePrecedent = livre
    setLivre({ ...livre, note })

    try {
      setLivre(await modifierLivre(livreId, construireModificationNote(livre, note)))
      // Les collections affichent aussi la note : elles se mettront à jour à leur prochaine ouverture.
      invaliderCacheCollections()
    }
    catch (erreur) {
      setLivre(livrePrecedent)
      await signalerErreur(erreur, t('bookDetail.ratingError'))
    }
  }

  async function retirerDeLaCollection(): Promise<boolean> {
    if (!collectionId) return false
    try {
      await retirerLivreDeCollection(collectionId, livreId)
      return true
    }
    catch (erreur) {
      await signalerErreur(erreur, t('collectionDetail.removeError'))
      return false
    }
  }

  async function ajouterACollection(collectionIdCible: number): Promise<boolean> {
    try {
      const collectionCible = await ajouterLivreDansCollection(collectionIdCible, { livreId })
      setMessageSucces(t('bookDetail.addedTo', { nom: collectionCible.nom }))
      return true
    }
    catch (erreur) {
      await signalerErreur(erreur, t('collectionDetail.addToCollectionError'))
      return false
    }
  }

  return {
    livre,
    collection,
    collections,
    lu: trouverLivre(collection, livreId)?.lu ?? null,
    chargement,
    messageErreur,
    messageSucces,
    effacerMessageErreur: () => setMessageErreur(null),
    effacerMessageSucces: () => setMessageSucces(null),
    changerLecture,
    noter,
    retirerDeLaCollection,
    ajouterACollection,
  }
}
