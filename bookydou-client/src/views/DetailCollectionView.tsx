import { Alert, Button, Group, Paper, Stack, Text, Title, VisuallyHidden } from '@mantine/core'
import { CircleAlert, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import GrilleLivresCollection from '../components/collections/GrilleLivresCollection'
import ListeLivresCollection from '../components/collections/ListeLivresCollection'
import MenuCollection from '../components/collections/MenuCollection'
import PanneauPartageCollection from '../components/collections/PanneauPartageCollection'
import SelecteurCollectionEntete from '../components/collections/SelecteurCollectionEntete'
import ModalSuppressionCollection from '../components/collections/ModalSuppressionCollection'
import ModalConfirmationCollection from '../components/collections/ModalConfirmationCollection'
import VueSagasCollection from '../components/collections/VueSagasCollection'
import IndicateurChargement from '../components/public/IndicateurChargement'
import SelecteurAffichageLivresCollection from '../components/collections/SelecteurAffichageLivresCollection'
import type { CollectionDetailDto, CollectionDto } from '../dto/collections/CollectionDto'
import type { LivreDto } from '../dto/livres/LivreDto'
import { useAffichageMobile } from '../hooks/useAffichageMobile'
import { useModeAffichageLivres } from '../hooks/useModeAffichageLivres'
import { useSessionUtilisateur, useUtilisateurConnecte } from '../hooks/useSessionUtilisateur'
import type { TailleTypographieTableau } from '../modeles/tableauLivresCollection'
import {
  ajouterLivreDansCollection,
  ErreurCollectionsApi,
  listerCollections,
  mettreEtatLectureLivresCollection,
  recupererCollection,
  retirerLivresDeCollection,
  supprimerCollection,
  quitterCollectionPartagee,
  obtenirCollectionEnCache,
  obtenirCollectionsEnCache,
} from '../services/collections'
import { ErreurLivresApi, modifierLivre, noterLivre } from '../services/livres'
import { reporterLivreModifie } from '../utils/tableauLivresCollection'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function DetailCollectionView() {
  const { t } = useTranslation()
  const { collectionId } = useParams()
  const navigate = useNavigate()
  const estAffichageMobile = useAffichageMobile()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const utilisateur = useUtilisateurConnecte()
  const collectionInitiale = obtenirCollectionEnCache(Number(collectionId))
  const collectionsInitiales = obtenirCollectionsEnCache()
  const [collection, setCollection] = useState<CollectionDetailDto | null>(collectionInitiale)
  const [collections, setCollections] = useState<CollectionDto[]>(collectionsInitiales ?? [])
  const [chargement, setChargement] = useState(!collectionInitiale)
  const [modeAffichage, setModeAffichage] = useModeAffichageLivres(utilisateur?.utilisateurId)
  const [livresFiltres, setLivresFiltres] = useState<CollectionDetailDto['livres']>(collectionInitiale?.livres ?? [])
  const [tailleTexteCollection, setTailleTexteCollection] = useState<TailleTypographieTableau>('normale')
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [partageOuvert, setPartageOuvert] = useState(false)
  const [suppressionOuverte, setSuppressionOuverte] = useState(false)
  const [departOuvert, setDepartOuvert] = useState(false)

  useEffect(() => {
    let annule = false

    async function chargerCollection() {
      const collectionEnCache = obtenirCollectionEnCache(Number(collectionId))
      if (!collectionEnCache) setChargement(true)
      setMessageErreur(null)

      try {
        const [collectionChargee, collectionsChargees] = await Promise.all([
          recupererCollection(Number(collectionId)),
          listerCollections(),
        ])
        // Une autre collection a été ouverte entre-temps : cette réponse ne doit pas la remplacer.
        if (annule) return
        setCollection(collectionChargee)
        if (utilisateur) localStorage.setItem(`bookydou.derniere-collection.${utilisateur.utilisateurId}`, String(collectionChargee.collectionId))
        setLivresFiltres(collectionChargee.livres)
        setCollections(collectionsChargees)
      }
      catch (erreur) {
        if (annule) return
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
        if (!annule) setChargement(false)
      }
    }

    void chargerCollection()
    return () => {
      annule = true
    }
  }, [actualiserUtilisateurConnecte, collectionId, t, utilisateur])

  async function mettreLectureLivres(livreIds: number[], lu: boolean) {
    if (!collectionId) {
      return
    }

    try {
      setCollection(await mettreEtatLectureLivresCollection(Number(collectionId), { livreIds, lu }))
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.readError'),
      )
    }
  }

  async function retirerLivres(livreIds: number[]) {
    if (!collectionId) {
      return
    }

    try {
      setCollection(await retirerLivresDeCollection(Number(collectionId), { livreIds }))
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.removeError'),
      )
    }
  }

  async function ajouterLivresACollection(collectionIdCible: number, livreIds: number[]) {
    try {
      for (const livreId of livreIds) {
        await ajouterLivreDansCollection(collectionIdCible, { livreId })
      }
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionDetail.addToCollectionError'),
      )
    }
  }

  async function enregistrerDepuisTableau(operation: Promise<LivreDto>, messageParDefaut: string) {
    try {
      const livreModifie = await operation
      setCollection((collectionActuelle) => collectionActuelle ? reporterLivreModifie(collectionActuelle, livreModifie) : collectionActuelle)
    }
    catch (erreur) {
      setMessageErreur(erreur instanceof ErreurLivresApi ? erreur.message : messageParDefaut)
    }
  }

  async function noterLivreDepuisTableau(livreId: number, valeur: string) {
    const note = valeur.trim() ? Number(valeur) : null
    if (note !== null && (!Number.isInteger(note) || note < 0 || note > 5)) {
      setMessageErreur(t('bookDetail.ratingInvalid'))
      return
    }
    await enregistrerDepuisTableau(noterLivre(livreId, note), t('bookDetail.ratingError'))
  }

  // Après une suppression ou un départ, retour à la liste ; en cas d'échec, la raison est affichée.
  async function quitterVue(operation: Promise<void>) {
    try {
      await operation
      void navigate('/collections/gestion')
    }
    catch (erreur) {
      setSuppressionOuverte(false)
      setDepartOuvert(false)
      setMessageErreur(erreur instanceof ErreurCollectionsApi ? erreur.message : t('collectionDetail.deleteError'))
    }
  }

  const peutModifier = collection?.role !== 'Lecture'
  const compteurLivres = collection ? (
    <Text className="collection-detail-compteur-principal">
      {t(collection.livres.length > 1 ? 'collectionDetail.bookCountMany' : 'collectionDetail.bookCountOne', { count: collection.livres.length })}
    </Text>
  ) : null
  const menuCollection = collection ? (
    <MenuCollection
      collection={collection}
      collections={collections}
      afficherChangementCollection={!estAffichageMobile}
      onPartager={() => setPartageOuvert(true)}
      onSupprimer={() => setSuppressionOuverte(true)}
      onQuitter={() => setDepartOuvert(true)}
    />
  ) : null
  const boutonAjoutLivre = collection ? (
    <Button
      className="collection-detail-action-principale"
      component={Link}
      to={`/livres/ajout?collectionId=${collection.collectionId}`}
      color="forest"
      radius="md"
      leftSection={<Plus size={18} aria-hidden="true" />}
    >
      {t('collectionDetail.addBook')}
    </Button>
  ) : null

  return (
    <MainView
      tailleContenu="112rem"
      classeContenu="page-publique-main collection-detail-main"
      contenuEnteteMobile={estAffichageMobile && collection ? (
        <>
          <SelecteurCollectionEntete collection={collection} collections={collections} />
          {menuCollection}
        </>
      ) : null}
    >
      <Stack className="espace-utilisateur-shell espace-utilisateur-shell-tableau" gap="lg">
        {chargement ? <IndicateurChargement /> : null}

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {collection ? (
          <>
            {estAffichageMobile ? (
              // Le nom visible est dans l'en-tête ; le titre reste présent pour les lecteurs d'écran.
              <VisuallyHidden component="h1">{collection.nom}</VisuallyHidden>
            ) : (
              <div className="collection-detail-workspace-entete">
                <Group justify="space-between" align="center" wrap="nowrap" className="collection-detail-ligne-titre">
                  <div className="collection-detail-identite">
                    <Title order={1} className="espace-utilisateur-titre collection-detail-titre-toolbar">
                      {collection.nom}
                    </Title>
                    {compteurLivres}
                  </div>
                  {collection.livres.length === 0 ? menuCollection : null}
                </Group>
              </div>
            )}

            {collection.livres.length > 0 ? (
              <>
                <div className={modeAffichage === 'liste' ? 'collection-tableau-conteneur' : 'collection-tableau-outils-communs'}>
                  <ListeLivresCollection
                    collectionId={collection.collectionId}
                    peutModifier={peutModifier}
                    collections={collections}
                    livres={collection.livres}
                    afficherTableau={modeAffichage === 'liste'}
                    onLivresFiltresChange={setLivresFiltres}
                    onTailleTypographieChange={setTailleTexteCollection}
                    choixAffichageMenu={estAffichageMobile && collection.livres.length > 0 ? (
                      <SelecteurAffichageLivresCollection
                        modeAffichage={modeAffichage}
                        onModeAffichageChange={setModeAffichage}
                        variante="menu"
                      />
                    ) : null}
                    actionsDebutBarre={!estAffichageMobile && peutModifier ? boutonAjoutLivre : null}
                    actionsFinBarre={!estAffichageMobile ? (
                      <Group gap="xs" wrap="nowrap" className="collection-detail-actions-affichage">
                        <SelecteurAffichageLivresCollection
                          modeAffichage={modeAffichage}
                          onModeAffichageChange={setModeAffichage}
                        />
                        {menuCollection}
                      </Group>
                    ) : null}
                    onAjouterLivresACollection={ajouterLivresACollection}
                    onLectureMasseChange={mettreLectureLivres}
                    onLivreModifier={(livreId, donnees) => enregistrerDepuisTableau(modifierLivre(livreId, donnees), t('bookEdit.saveError'))}
                    onLivreNoter={noterLivreDepuisTableau}
                    onRetirerLivres={retirerLivres}
                  />
                </div>
                {modeAffichage === 'sagas' ? (
                  <VueSagasCollection collection={collection} livresFiltres={livresFiltres} peutModifier={peutModifier} onCollectionChange={setCollection} />
                ) : null}
                {modeAffichage === 'cartesPetites' || modeAffichage === 'cartesMoyennes' ? (
                <GrilleLivresCollection
                  collectionId={collection.collectionId}
                  livres={livresFiltres}
                  tailleTexte={tailleTexteCollection}
                  tailleCartes={modeAffichage === 'cartesMoyennes' ? 'moyenne' : 'petite'}
                />
                ) : null}
              </>
            ) : (
              <Paper className="espace-utilisateur-carte collection-vide" radius="xl" p="xl">
                <Stack gap="md">
                  <Text className="espace-utilisateur-texte">{t('collectionDetail.empty')}</Text>
                  {peutModifier ? boutonAjoutLivre : null}
                </Stack>
              </Paper>
            )}

            <PanneauPartageCollection collectionId={collection.collectionId} ouvert={partageOuvert} onFermer={() => setPartageOuvert(false)} />
            <ModalSuppressionCollection
              ouverte={suppressionOuverte}
              nomCollection={collection.nom}
              nombreLivres={collection.livres.length}
              estCollectionParDefaut={collection.estParDefaut}
              suppressionEnCours={false}
              onFermer={() => setSuppressionOuverte(false)}
              onConfirmer={() => void quitterVue(supprimerCollection(collection.collectionId))}
            />
            <ModalConfirmationCollection
              ouverte={departOuvert}
              titre={t('collectionMenu.leave')}
              message={t('collectionMenu.leaveConfirm')}
              libelleConfirmation={t('collectionMenu.leave')}
              onFermer={() => setDepartOuvert(false)}
              onConfirmer={() => void quitterVue(quitterCollectionPartagee(collection.collectionId))}
            />

          </>
        ) : null}
      </Stack>
    </MainView>
  )
}

export default DetailCollectionView
