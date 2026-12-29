import { ActionIcon, Alert, Badge, Button, Group, Paper, SimpleGrid, Stack, Text, Title, Tooltip } from '@mantine/core'
import { Check, CircleAlert, Plus, Star, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import ModalSuppressionCollection from '../components/collections/ModalSuppressionCollection'
import type { CollectionDto } from '../dto/collections/CollectionDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import IndicateurChargement from '../components/public/IndicateurChargement'
import {
  definirCollectionParDefaut,
  ErreurCollectionsApi,
  listerCollections,
  obtenirCollectionsEnCache,
  supprimerCollection,
} from '../services/collections'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function MesCollectionsView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [collectionsInitiales] = useState(obtenirCollectionsEnCache)
  const [collections, setCollections] = useState<CollectionDto[]>(collectionsInitiales ?? [])
  const [chargement, setChargement] = useState(!collectionsInitiales)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [collectionASupprimer, setCollectionASupprimer] = useState<CollectionDto | null>(null)
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)
  const [collectionParDefautEnCours, setCollectionParDefautEnCours] = useState<number | null>(null)
  const identifiantChargementCollections = useRef(0)
  const collectionsTriees = [...collections].sort((premiereCollection, secondeCollection) => {
    if (premiereCollection.estParDefaut === secondeCollection.estParDefaut) {
      return premiereCollection.nom.localeCompare(secondeCollection.nom, 'fr', {
        sensitivity: 'base',
      })
    }

    return premiereCollection.estParDefaut ? -1 : 1
  })

  useEffect(() => {
    async function chargerCollections() {
      const identifiantChargement = ++identifiantChargementCollections.current
      // Une liste déjà affichée reste visible pendant sa mise à jour.
      if (!obtenirCollectionsEnCache()) setChargement(true)
      setMessageErreur(null)

      try {
        let collectionsChargees: CollectionDto[]

        try {
          collectionsChargees = await listerCollections()
        }
        catch (erreur) {
          if (!(erreur instanceof ErreurCollectionsApi) || erreur.codeStatut !== 401) {
            throw erreur
          }

          await actualiserUtilisateurConnecte()
          collectionsChargees = await listerCollections()
        }

        if (identifiantChargement !== identifiantChargementCollections.current) {
          return
        }

        setCollections(collectionsChargees)
        setMessageErreur(null)
      }
      catch (erreur) {
        if (identifiantChargement !== identifiantChargementCollections.current) {
          return
        }

        console.error('[BookyDou] Échec du chargement des collections', erreur)

        setMessageErreur(
          erreur instanceof ErreurCollectionsApi
            ? erreur.message
            : t('collections.loadError'),
        )
      }
      finally {
        if (identifiantChargement === identifiantChargementCollections.current) {
          setChargement(false)
        }
      }
    }

    void chargerCollections()
  }, [actualiserUtilisateurConnecte, t])

  async function confirmerSuppressionCollection() {
    if (!collectionASupprimer) {
      return
    }

    setSuppressionEnCours(true)
    setMessageErreur(null)

    try {
      await supprimerCollection(collectionASupprimer.collectionId)
      setCollections((collectionsActuelles) => collectionsActuelles.filter(
        (collection) => collection.collectionId !== collectionASupprimer.collectionId,
      ))
      setCollectionASupprimer(null)
    }
    catch (erreur) {
      if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
        await actualiserUtilisateurConnecte()
        return
      }

      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.deleteError'),
      )
    }
    finally {
      setSuppressionEnCours(false)
    }
  }

  async function definirCommeCollectionParDefaut(collectionId: number) {
    setCollectionParDefautEnCours(collectionId)
    setMessageErreur(null)

    try {
      await definirCollectionParDefaut(collectionId)
      setCollections((collectionsActuelles) => collectionsActuelles.map((collection) => ({
        ...collection,
        estParDefaut: collection.collectionId === collectionId,
      })))
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collections.defaultError'),
      )
    }
    finally {
      setCollectionParDefautEnCours(null)
    }
  }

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
          className="collection-creation-bouton"
          leftSection={<Plus size={18} aria-hidden="true" />}
        >
          {t('collections.create')}
        </Button>

        {chargement ? <IndicateurChargement /> : null}

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {!chargement && collectionsTriees.length > 0 ? (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md" className="collection-grille">
              {collectionsTriees.map((collection) => (
                <Paper
                  key={collection.collectionId}
                  className={`espace-utilisateur-carte collection-carte${collection.estParDefaut ? ' collection-carte-defaut' : ''}`}
                  radius="lg"
                  p={0}
                  onDoubleClick={() => {
                    void navigate(`/collections/${collection.collectionId}`)
                  }}
                >
                  <Stack gap="sm" className="collection-carte-contenu">
                    <Group justify="space-between" align="center" gap="sm" className="collection-carte-entete">
                      {collection.estParDefaut ? (
                        <Badge
                          color="forest"
                          variant="light"
                          className="collection-carte-badge"
                          leftSection={<Check size={14} aria-hidden="true" />}
                        >
                          {t('collections.defaultBadge')}
                        </Badge>
                      ) : (
                        <span className="collection-carte-repere" aria-hidden="true" />
                      )}
                      <ActionIcon
                        className="collection-carte-bouton-suppression"
                        variant="subtle"
                        color="red"
                        radius="xl"
                        aria-label={t('collections.deleteAriaLabel', { nom: collection.nom })}
                        onClick={(event) => {
                          event.stopPropagation()
                          setCollectionASupprimer(collection)
                        }}
                        onDoubleClick={(event) => {
                          event.stopPropagation()
                        }}
                      >
                        <X size={16} aria-hidden="true" />
                      </ActionIcon>
                    </Group>

                    <Title order={2} className="collection-carte-titre">
                      <Link
                        className="espace-utilisateur-titre espace-utilisateur-titre-lien"
                        to={`/collections/${collection.collectionId}`}
                      >
                        {collection.nom}
                      </Link>
                    </Title>

                    <Text className={`espace-utilisateur-texte collection-carte-description${collection.description ? '' : ' collection-carte-description-vide'}`}>
                      {collection.description || t('collections.noDescription')}
                    </Text>
                    <Text size="sm" className="espace-utilisateur-meta">
                      {collection.estProprietaire
                        ? t('collectionsInfo.personal')
                        : t('collectionsInfo.sharedBy', { login: collection.proprietaireLogin })}
                      {' · '}{t(`roles.${collection.role}`)}
                    </Text>

                    <Group justify="space-between" align="end" gap="sm" className="collection-carte-bas">
                      <Group gap="xs" className="collection-carte-metriques">
                        <div className="collection-carte-metrique">
                          <Text className="collection-carte-metrique-valeur">
                            {collection.nombreLivres}
                          </Text>
                          <Text className="collection-carte-metrique-libelle">
                            {t('collections.totalBooks')}
                          </Text>
                        </div>
                        <div className="collection-carte-metrique">
                          <Text className="collection-carte-metrique-valeur">
                            {collection.nombreLivresLus}
                          </Text>
                          <Text className="collection-carte-metrique-libelle">
                            {t('collections.readBooks')}
                          </Text>
                        </div>
                      </Group>

                      {!collection.estParDefaut ? (
                        <Tooltip label={t('collections.setDefault')}>
                          <ActionIcon
                            radius="xl"
                            variant="subtle"
                            color="forest"
                            className="collection-carte-action-defaut"
                            aria-label={t('collections.setDefault')}
                            disabled={collectionParDefautEnCours !== null}
                            loading={collectionParDefautEnCours === collection.collectionId}
                            onClick={(event) => {
                              event.stopPropagation()
                              void definirCommeCollectionParDefaut(collection.collectionId)
                            }}
                            onDoubleClick={(event) => {
                              event.stopPropagation()
                            }}
                          >
                            <Star size={16} aria-hidden="true" />
                          </ActionIcon>
                        </Tooltip>
                      ) : null}
                    </Group>
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
          ) : null}

        {!chargement && !messageErreur && collectionsTriees.length === 0 ? (
            <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
              <Text className="espace-utilisateur-texte">{t('collections.empty')}</Text>
            </Paper>
        ) : null}

        <ModalSuppressionCollection
          ouverte={collectionASupprimer !== null}
          nomCollection={collectionASupprimer?.nom ?? ''}
          nombreLivres={collectionASupprimer?.nombreLivres ?? 0}
          estCollectionParDefaut={collectionASupprimer?.estParDefaut ?? false}
          suppressionEnCours={suppressionEnCours}
          onFermer={() => {
            if (!suppressionEnCours) {
              setCollectionASupprimer(null)
            }
          }}
          onConfirmer={() => {
            void confirmerSuppressionCollection()
          }}
        />
      </Stack>
    </MainView>
  )
}

export default MesCollectionsView
