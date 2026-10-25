import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import EcranChargement from '../components/public/EcranChargement'
import type { CollectionDto } from '../dto/collections/CollectionDto'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import { useSessionUtilisateur, useUtilisateurConnecte } from '../hooks/useSessionUtilisateur'
import {
  ErreurCollectionsApi,
  listerCollections,
  obtenirCollectionEnCache,
  obtenirCollectionsEnCache,
  recupererCollection,
} from '../services/collections'
import { chargerDetailCollectionView } from '../utils/chargementVues'

function choisirCollectionOuverture(collections: CollectionDto[], utilisateur: UtilisateurConnecteDto | null) {
  const collectionParDefaut = collections.find(collection => collection.estParDefaut)
  const cleDerniereCollection = utilisateur ? `bookydou.derniere-collection.${utilisateur.utilisateurId}` : null
  const derniereCollectionId = cleDerniereCollection ? Number(localStorage.getItem(cleDerniereCollection)) : null
  const derniereCollection = collections.find(collection => collection.collectionId === derniereCollectionId)
  return collectionParDefaut ?? derniereCollection ?? collections[0]
}

function AccueilUtilisateurView() {
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const utilisateur = useUtilisateurConnecte()

  useEffect(() => {
    async function ouvrirCollection() {
      try {
        const chargementVueDetail = chargerDetailCollectionView()

        // Collection déjà présente sur l'appareil : elle s'ouvre sans attendre l'API,
        // puis la vue la met à jour en arrière-plan.
        const collectionsMemorisees = obtenirCollectionsEnCache()
        const collectionMemorisee = collectionsMemorisees ? choisirCollectionOuverture(collectionsMemorisees, utilisateur) : undefined
        if (collectionMemorisee && obtenirCollectionEnCache(collectionMemorisee.collectionId)) {
          await chargementVueDetail
          void navigate(`/collections/${collectionMemorisee.collectionId}`, { replace: true })
          return
        }

        const collections = await listerCollections()
        const collection = choisirCollectionOuverture(collections, utilisateur)
        if (!collection) {
          void navigate('/collections/gestion', { replace: true })
          return
        }

        await Promise.all([
          chargementVueDetail,
          recupererCollection(collection.collectionId),
        ])
        void navigate(`/collections/${collection.collectionId}`, { replace: true })
      }
      catch (erreur) {
        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        void navigate('/collections/gestion', { replace: true })
      }
    }

    if (utilisateur) void ouvrirCollection()
  }, [actualiserUtilisateurConnecte, navigate, utilisateur])

  return <EcranChargement delaiMs={0} pleinEcran />
}

export default AccueilUtilisateurView
