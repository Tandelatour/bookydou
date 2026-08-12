import { Alert, Button, Group, Loader, Paper, Stack, Text, Title } from '@mantine/core'
import { CircleAlert, Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import GrilleLivresCollection from '../components/collections/GrilleLivresCollection'
import ListeLivresCollection from '../components/collections/ListeLivresCollection'
import SelecteurAffichageLivresCollection, {
  type ModeAffichageLivresCollection,
} from '../components/collections/SelecteurAffichageLivresCollection'
import type { CollectionDetailDto } from '../dto/collections/CollectionDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import {
  ErreurCollectionsApi,
  marquerTouteCollectionCommeLue,
  mettreEtatLectureCollection,
  recupererCollection,
  supprimerCollection,
} from '../services/collections'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function DetailCollectionView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { collectionId } = useParams()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [collection, setCollection] = useState<CollectionDetailDto | null>(null)
  const [chargement, setChargement] = useState(true)
  const [modeAffichage, setModeAffichage] = useState<ModeAffichageLivresCollection>('liste')
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  useEffect(() => {
    async function chargerCollection() {
      setChargement(true)
      setMessageErreur(null)

      try {
        setCollection(await recupererCollection(Number(collectionId)))
      }
      catch (erreur) {
        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurCollectionsApi
            ? erreur.message
            : t('collectionDetail.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerCollection()
  }, [actualiserUtilisateurConnecte, collectionId, t])

  async function inverserLecture(livreId: number, lu: boolean) {
    if (!collectionId) {
      return
    }

    try {
      setCollection(await mettreEtatLectureCollection(Number(collectionId), livreId, { lu }))
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.readError'),
      )
    }
  }

  async function toutMarquerCommeLu() {
    if (!collectionId) {
      return
    }

    try {
      setCollection(await marquerTouteCollectionCommeLue(Number(collectionId)))
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.readAllError'),
      )
    }
  }

  async function supprimerCetteCollection() {
    if (!collectionId) {
      return
    }

    try {
      await supprimerCollection(Number(collectionId))
      void navigate('/mes-collections', { replace: true })
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.deleteError'),
      )
    }
  }

  return (
    <MainView
      tailleContenu="xl"
      classeContenu="page-publique-main"
    >
      <Stack className="espace-utilisateur-shell espace-utilisateur-shell-large" gap="lg">
        {collection ? (
          <Title order={1} className="espace-utilisateur-titre">
            {collection.nom}
          </Title>
        ) : null}

        {chargement ? (
          <div className="liste-utilisateurs-etat">
            <Loader color="forest" size="sm" />
            <Text>{t('collectionDetail.loading')}</Text>
          </div>
        ) : null}

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {collection ? (
          <>
            <Paper className="espace-utilisateur-carte collection-detail-outils" radius="xl" p="lg">
              <Group justify="space-between" align="center" className="collection-detail-barre-actions">
                <Group className="collection-detail-actions">
                  <Button component={Link} to={`/livres/ajout?collectionId=${collection.collectionId}`} color="forest" radius="xl" leftSection={<Plus size={18} aria-hidden="true" />}>
                    {t('collectionDetail.addBook')}
                  </Button>
                  <Button component={Link} to={`/collections/${collection.collectionId}/modifier`} radius="xl" variant="light" color="forest" leftSection={<Pencil size={18} aria-hidden="true" />}>
                    {t('collectionDetail.edit')}
                  </Button>
                  <Button radius="xl" variant="light" color="olive" onClick={() => void toutMarquerCommeLu()}>
                    {t('collectionDetail.markAllRead')}
                  </Button>
                  <Button radius="xl" variant="subtle" color="red" onClick={() => void supprimerCetteCollection()}>
                    {t('collectionDetail.delete')}
                  </Button>
                </Group>

                {collection.livres.length > 0 ? (
                  <SelecteurAffichageLivresCollection
                    modeAffichage={modeAffichage}
                    onModeAffichageChange={setModeAffichage}
                  />
                ) : null}
              </Group>
            </Paper>

            {collection.livres.length > 0 ? (
              modeAffichage === 'liste' ? (
                <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
                  <ListeLivresCollection
                    collectionId={collection.collectionId}
                    livres={collection.livres}
                    onLectureChange={(livreId, lu) => {
                      void inverserLecture(livreId, lu)
                    }}
                  />
                </Paper>
              ) : (
                <GrilleLivresCollection
                  collectionId={collection.collectionId}
                  livres={collection.livres}
                  onLectureChange={(livreId, lu) => {
                    void inverserLecture(livreId, lu)
                  }}
                  tailleCartes={modeAffichage === 'cartesMoyennes' ? 'moyenne' : 'petite'}
                />
              )
            ) : (
              <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
                <Text className="espace-utilisateur-texte">{t('collectionDetail.empty')}</Text>
              </Paper>
            )}
          </>
        ) : null}
      </Stack>
    </MainView>
  )
}

export default DetailCollectionView
