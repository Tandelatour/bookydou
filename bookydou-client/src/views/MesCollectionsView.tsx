import { Alert, Button, Loader, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { CircleAlert, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { CollectionDto } from '../dto/collections/CollectionDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import { ErreurCollectionsApi, listerCollections } from '../services/collections'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function MesCollectionsView() {
  const { t } = useTranslation()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [collections, setCollections] = useState<CollectionDto[]>([])
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  useEffect(() => {
    async function chargerCollections() {
      setChargement(true)
      setMessageErreur(null)

      try {
        setCollections(await listerCollections())
      }
      catch (erreur) {
        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurCollectionsApi
            ? erreur.message
            : t('collections.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerCollections()
  }, [actualiserUtilisateurConnecte, t])

  return (
    <MainView
      tailleContenu="xl"
      classeContenu="page-publique-main"
    >
      <Stack className="espace-utilisateur-shell espace-utilisateur-shell-large" gap="lg">
        <Title order={1} className="espace-utilisateur-titre">
          {t('collections.title')}
        </Title>

        <Button
          component={Link}
          to="/collections/nouvelle"
          color="forest"
          radius="xl"
          leftSection={<Plus size={18} aria-hidden="true" />}
        >
          {t('collections.create')}
        </Button>

        {chargement ? (
          <div className="liste-utilisateurs-etat">
            <Loader color="forest" size="sm" />
            <Text>{t('collections.loading')}</Text>
          </div>
        ) : null}

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {!chargement && !messageErreur ? (
          collections.length > 0 ? (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              {collections.map((collection) => (
                <Paper key={collection.collectionId} className="espace-utilisateur-carte" radius="xl" p="xl">
                  <Stack gap="sm">
                    <Title
                      order={2}
                      className="espace-utilisateur-titre espace-utilisateur-titre-lien"
                      component={Link}
                      to={`/collections/${collection.collectionId}`}
                    >
                      {collection.nom}
                    </Title>
                    <Text className="espace-utilisateur-texte">
                      {collection.description || t('collections.noDescription')}
                    </Text>
                    <Text className="espace-utilisateur-meta">
                      {t('collections.summary', {
                        total: collection.nombreLivres,
                        lus: collection.nombreLivresLus,
                      })}
                    </Text>
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
          ) : (
            <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
              <Text className="espace-utilisateur-texte">{t('collections.empty')}</Text>
            </Paper>
          )
        ) : null}
      </Stack>
    </MainView>
  )
}

export default MesCollectionsView
