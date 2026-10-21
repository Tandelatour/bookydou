import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import EcranChargement from '../components/public/EcranChargement'
import { useSessionUtilisateur, useUtilisateurConnecte } from '../hooks/useSessionUtilisateur'
import { ErreurCollectionsApi, listerCollections, recupererCollection } from '../services/collections'
import { chargerDetailCollectionView } from '../utils/chargementVues'

function AccueilUtilisateurView() {
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const utilisateur = useUtilisateurConnecte()

  useEffect(() => {
    async function ouvrirCollection() {
      try {
        const chargementVueDetail = chargerDetailCollectionView()
        const collections = await listerCollections()
        const collectionParDefaut = collections.find(collection => collection.estParDefaut)
        const cleDerniereCollection = utilisateur ? `bookydou.derniere-collection.${utilisateur.utilisateurId}` : null
        const derniereCollectionId = cleDerniereCollection ? Number(localStorage.getItem(cleDerniereCollection)) : null
        const derniereCollection = collections.find(collection => collection.collectionId === derniereCollectionId)
        const collection = collectionParDefaut ?? derniereCollection ?? collections[0]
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
