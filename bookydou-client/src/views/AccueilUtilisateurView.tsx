import { Loader } from '@mantine/core'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import { ErreurCollectionsApi, recupererCollectionParDefaut } from '../services/collections'

function AccueilUtilisateurView() {
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()

  useEffect(() => {
    async function ouvrirCollectionParDefaut() {
      try {
        const collection = await recupererCollectionParDefaut()
        void navigate(`/collections/${collection.collectionId}`, { replace: true })
      }
      catch (erreur) {
        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 404) {
          void navigate('/mes-collections', { replace: true })
          return
        }

        void navigate('/mes-collections', { replace: true })
      }
    }

    void ouvrirCollectionParDefaut()
  }, [actualiserUtilisateurConnecte, navigate])

  return <Loader color="forest" size="sm" />
}

export default AccueilUtilisateurView
