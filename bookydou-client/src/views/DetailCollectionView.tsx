import { Alert, Button, Group, Paper, Stack, Text, Title, VisuallyHidden } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { CircleAlert, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import GrilleLivresCollection from '../components/collections/GrilleLivresCollection'
import ListeLivresCollection from '../components/collections/ListeLivresCollection'
import MenuCollection from '../components/collections/MenuCollection'
import PanneauPartageCollection from '../components/collections/PanneauPartageCollection'
import SelecteurCollectionEntete from '../components/collections/SelecteurCollectionEntete'
import ModalSuppressionCollection from '../components/collections/ModalSuppressionCollection'
import ModalConfirmationCollection from '../components/collections/ModalConfirmationCollection'
import IndicateurChargement from '../components/public/IndicateurChargement'
import SelecteurAffichageLivresCollection, {
  type ModeAffichageLivresCollection,
} from '../components/collections/SelecteurAffichageLivresCollection'
import type { CollectionDetailDto, CollectionDto } from '../dto/collections/CollectionDto'
import type { ModifierLivreDto } from '../dto/livres/LivreDto'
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
  invaliderCacheCollections,
  obtenirCollectionEnCache,
  obtenirCollectionsEnCache,
} from '../services/collections'
import { ErreurLivresApi, modifierLivre } from '../services/livres'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function DetailCollectionView() {
  const { t } = useTranslation()
  const { collectionId } = useParams()
  const navigate = useNavigate()
  const estAffichageMobile = useMediaQuery('(max-width: 48rem)')
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const utilisateur = useUtilisateurConnecte()
  const collectionInitiale = obtenirCollectionEnCache(Number(collectionId))
  const collectionsInitiales = obtenirCollectionsEnCache()
  const [collection, setCollection] = useState<CollectionDetailDto | null>(collectionInitiale)
  const [collections, setCollections] = useState<CollectionDto[]>(collectionsInitiales ?? [])
  const [chargement, setChargement] = useState(!collectionInitiale)
  const [modeAffichage, setModeAffichage] = useState<ModeAffichageLivresCollection>('liste')
  const modeAffichageInitialisePour = useRef<number | null>(null)
  const [livresFiltres, setLivresFiltres] = useState<CollectionDetailDto['livres']>(collectionInitiale?.livres ?? [])
  const [tailleTexteCollection, setTailleTexteCollection] = useState<TailleTypographieTableau>('normale')
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [partageOuvert, setPartageOuvert] = useState(false)
  const [suppressionOuverte, setSuppressionOuverte] = useState(false)
  const [departOuvert, setDepartOuvert] = useState(false)

  useEffect(() => {
    if (!utilisateur || modeAffichageInitialisePour.current === utilisateur.utilisateurId) {
      return
    }

    const modeMemorise = localStorage.getItem(`bookydou.mode-affichage-livres.${utilisateur.utilisateurId}`)
    if (modeMemorise === 'liste' || modeMemorise === 'cartesPetites' || modeMemorise === 'cartesMoyennes') {
      setModeAffichage(modeMemorise)
    }
    modeAffichageInitialisePour.current = utilisateur.utilisateurId
  }, [utilisateur])

  useEffect(() => {
    if (!utilisateur || modeAffichageInitialisePour.current !== utilisateur.utilisateurId) {
      return
    }

    localStorage.setItem(`bookydou.mode-affichage-livres.${utilisateur.utilisateurId}`, modeAffichage)
  }, [modeAffichage, utilisateur])

  useEffect(() => {
    async function chargerCollection() {
      const collectionEnCache = obtenirCollectionEnCache(Number(collectionId))
      if (!collectionEnCache) setChargement(true)
      setMessageErreur(null)

      try {
        const [collectionChargee, collectionsChargees] = await Promise.all([
          recupererCollection(Number(collectionId)),
          listerCollections(),
        ])
        setCollection(collectionChargee)
        if (utilisateur) localStorage.setItem(`bookydou.derniere-collection.${utilisateur.utilisateurId}`, String(collectionChargee.collectionId))
        setLivresFiltres(collectionChargee.livres)
        setCollections(collectionsChargees)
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

  async function modifierLivreDepuisTableau(livreId: number, donnees: ModifierLivreDto) {
    try {
      const livreModifie = await modifierLivre(livreId, donnees)
      setCollection((collectionActuelle) => collectionActuelle
        ? {
            ...collectionActuelle,
            livres: collectionActuelle.livres.map((livre) => (
              livre.livreId === livreModifie.livreId
                ? {
                    ...livre,
                    auteurTexte: livreModifie.auteurTexte,
                    dateCreationLivre: livreModifie.dateCreation,
                    datePublication: livreModifie.datePublication,
                    description: livreModifie.description,
                    editeur: livreModifie.editeur,
                    editionNom: livreModifie.editionNom,
                    imageUrl: livreModifie.imageUrl,
                    note: livreModifie.note,
                    tome: livreModifie.tome,
                    titre: livreModifie.titre,
                  }
                : livre
            )),
          }
        : collectionActuelle)
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurLivresApi
          ? erreur.message
          : t('bookEdit.saveError'),
      )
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
                    onLivreModifier={modifierLivreDepuisTableau}
                    onRetirerLivres={retirerLivres}
                  />
                </div>
                {modeAffichage !== 'liste' ? (
                <GrilleLivresCollection
                  collectionId={collection.collectionId}
                  livres={livresFiltres}
                  tailleTexte={tailleTexteCollection}
                  tailleCartes={modeAffichage === 'cartesMoyennes' ? 'moyenne' : 'petite'}
                />
                ) : null}
              </>
            ) : (
              <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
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
              onConfirmer={() => void supprimerCollection(collection.collectionId).then(() => navigate('/collections/gestion'))}
            />
            <ModalConfirmationCollection
              ouverte={departOuvert}
              titre={t('collectionMenu.leave')}
              message={t('collectionMenu.leaveConfirm')}
              libelleConfirmation={t('collectionMenu.leave')}
              onFermer={() => setDepartOuvert(false)}
              onConfirmer={() => void quitterCollectionPartagee(collection.collectionId).then(() => { invaliderCacheCollections(); navigate('/collections/gestion') })}
            />

          </>
        ) : null}
      </Stack>
    </MainView>
  )
}

export default DetailCollectionView
