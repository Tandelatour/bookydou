import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import IndicateurChargement from '../components/public/IndicateurChargement'
import { useSessionUtilisateur, useUtilisateurConnecte } from '../hooks/useSessionUtilisateur'
import { ErreurCollectionsApi, listerCollections } from '../services/collections'

function AccueilUtilisateurView() {
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const utilisateur = useUtilisateurConnecte()

  useEffect(() => {
    async function ouvrirCollection() {
      try {
        const collections = await listerCollections()
        const collectionParDefaut = collections.find(collection => collection.estParDefaut)
        const cleDerniereCollection = utilisateur ? `bookydou.derniere-collection.${utilisateur.utilisateurId}` : null
        const derniereCollectionId = cleDerniereCollection ? Number(localStorage.getItem(cleDerniereCollection)) : null
        const derniereCollection = collections.find(collection => collection.collectionId === derniereCollectionId)
        const collection = collectionParDefaut ?? derniereCollection ?? collections[0]
        if (collection) void navigate(`/collections/${collection.collectionId}`, { replace: true })
        else void navigate('/collections/gestion', { replace: true })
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

  return <IndicateurChargement hauteurMinimale="100svh" />
}

export default AccueilUtilisateurView
