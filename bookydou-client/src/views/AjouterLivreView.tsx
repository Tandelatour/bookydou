import { Alert, Box, Paper, SegmentedControl, Stack, Text } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ConfirmationAjoutLivre from '../components/livres/ConfirmationAjoutLivre'
import FormulaireSaisieLivre from '../components/livres/FormulaireSaisieLivre'
import PanneauRechercheLivre from '../components/livres/PanneauRechercheLivre'
import PanneauSeriesLivres from '../components/livres/PanneauSeriesLivres'
import SelecteurCollectionAjoutLivre from '../components/collections/SelecteurCollectionAjoutLivre'
import BannierePagePublique from '../components/public/BannierePagePublique'
import type { CollectionDetailDto } from '../dto/collections/CollectionDto'
import type { SerieLivresDto, TomeSerieDto } from '../dto/livres/SerieLivresDto'
import { useRechercheAjoutLivre } from '../hooks/useRechercheAjoutLivre'
import { useRechercheSeries } from '../hooks/useRechercheSeries'
import {
  ajouterLivreDansCollection,
  creerOuAjouterLivreDansCollection,
  recupererCollectionParDefaut,
} from '../services/collections'
import { creerLivre, televerserImageCouverture } from '../services/livres'
import { messageDepuisErreur } from '../utils/erreurs'
import { preparerLivrePourApi } from '../utils/livres'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

type ModeAjoutLivre = 'recherche' | 'manuel'

type LivreAjoute = {
  message: string
  collectionId: number
  onAnnuler?: () => void
}

function AjouterLivreView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const collectionIdParametre = searchParams.get('collectionId')
  const [collectionIdSelectionnee, setCollectionIdSelectionnee] = useState<number | null>(
    collectionIdParametre ? Number(collectionIdParametre) : null,
  )
  const [modeAjout, setModeAjout] = useState<ModeAjoutLivre>('recherche')
  const [imageCouverture, setImageCouverture] = useState<File | null>(null)
  const [estEnCoursCreation, setEstEnCoursCreation] = useState(false)
  const [estEnCoursAjoutExistant, setEstEnCoursAjoutExistant] = useState(false)
  const [scannerOuvert, setScannerOuvert] = useState(false)
  const [livreAjoute, setLivreAjoute] = useState<LivreAjoute | null>(null)
  const livreVenantDuScannerRef = useRef(false)
  const recherche = useRechercheAjoutLivre(modeAjout === 'recherche')
  const rechercheSeries = useRechercheSeries(
    modeAjout === 'recherche' ? recherche.termeRecherche : '',
    collectionIdSelectionnee,
    obtenirCollectionIdCible,
  )
  const collectionIdAffiche = collectionIdSelectionnee?.toString() ?? null

  async function obtenirCollectionIdCible(): Promise<number | null> {
    if (collectionIdSelectionnee) {
      return collectionIdSelectionnee
    }

    const collectionParDefaut = await recupererCollectionParDefaut()
    setCollectionIdSelectionnee(collectionParDefaut.collectionId)
    return collectionParDefaut.collectionId
  }

  // Le livre qui vient d'être ajouté est le plus récent de la collection, qu'il ait un ISBN ou non.
  async function enregistrerCouverture(collection: CollectionDetailDto): Promise<boolean> {
    if (!imageCouverture) {
      return true
    }

    const livreAjouteRecemment = collection.livres.reduce<CollectionDetailDto['livres'][number] | null>(
      (plusRecent, livre) => (!plusRecent || livre.dateAjoutCollection > plusRecent.dateAjoutCollection ? livre : plusRecent),
      null,
    )

    if (!livreAjouteRecemment) {
      return false
    }

    try {
      await televerserImageCouverture(livreAjouteRecemment.livreId, imageCouverture)
      return true
    }
    catch {
      return false
    }
  }

  function terminerAjout(collectionIdCible: number, titre: string, continuer: boolean) {
    if (!continuer) {
      void navigate(`/collections/${collectionIdCible}`, { replace: true })
      return
    }

    recherche.reinitialiserSaisie()
    rechercheSeries.reinitialiser()
    recherche.setMessageSucces(null)
    setImageCouverture(null)
    setModeAjout('recherche')
    setLivreAjoute({ message: t('books.addedConfirmation', { titre }), collectionId: collectionIdCible })

    if (livreVenantDuScannerRef.current) {
      setScannerOuvert(true)
    }
  }

  async function ajouterLivreExistantALaCollection(continuer: boolean) {
    if (!recherche.livreExistant || estEnCoursAjoutExistant) {
      return
    }

    setEstEnCoursAjoutExistant(true)
    recherche.setMessageErreur(null)

    try {
      const collectionIdCible = await obtenirCollectionIdCible()

      if (collectionIdCible) {
        await ajouterLivreDansCollection(collectionIdCible, { livreId: recherche.livreExistant.livreId })
        terminerAjout(collectionIdCible, recherche.livreExistant.titre, continuer)
      }
    }
    catch (erreur) {
      recherche.setMessageErreur(messageDepuisErreur(erreur, t('books.addToCollectionError')))
    }
    finally {
      setEstEnCoursAjoutExistant(false)
    }
  }

  async function creerEtAjouter(continuer: boolean) {
    if (estEnCoursCreation) {
      return
    }

    setEstEnCoursCreation(true)
    recherche.setMessageErreur(null)
    recherche.setMessageSucces(null)

    try {
      const donnees = preparerLivrePourApi(recherche.valeurs)
      const collectionIdCible = await obtenirCollectionIdCible()

      if (!collectionIdCible) {
        let livre = await creerLivre(donnees)
        if (imageCouverture) {
          livre = await televerserImageCouverture(livre.livreId, imageCouverture)
        }
        void navigate(`/livres/${livre.livreId}`, { replace: true })
        return
      }

      const collection = await creerOuAjouterLivreDansCollection(collectionIdCible, donnees)
      const couvertureEnregistree = await enregistrerCouverture(collection)

      // Si la couverture n'a pas pu être enregistrée, on reste sur l'écran pour le signaler.
      terminerAjout(collectionIdCible, donnees.titre, continuer || !couvertureEnregistree)

      if (!couvertureEnregistree) {
        recherche.setMessageErreur(t('books.coverUploadError'))
      }
    }
    catch (erreur) {
      recherche.setMessageErreur(messageDepuisErreur(erreur, t('books.createError')))
    }
    finally {
      setEstEnCoursCreation(false)
    }
  }

  async function traiterIsbnDetecte(isbn: string) {
    livreVenantDuScannerRef.current = true
    setLivreAjoute(null)
    setModeAjout('recherche')
    recherche.changerTermeRecherche(isbn)
    rechercheSeries.reinitialiser()
    await recherche.lancerRecherche(isbn)
  }

  async function rechercher(terme: string) {
    setLivreAjoute(null)
    await Promise.all([recherche.lancerRecherche(terme), rechercheSeries.lancerRecherche(terme)])
  }

  async function ajouterTomesCoches() {
    setLivreAjoute(null)
    const ajout = await rechercheSeries.ajouterTomesCoches()
    if (ajout) {
      setLivreAjoute({ message: t('books.series.added', { count: ajout.nombre }), collectionId: ajout.collectionId })
    }
  }

  async function ajouterTomeGlisse(serie: SerieLivresDto, tome: TomeSerieDto) {
    const ajout = await rechercheSeries.ajouterTome(serie, tome)
    if (!ajout) {
      return
    }

    const { collectionId, livreId } = ajout
    setLivreAjoute({
      message: t('books.series.tomeAdded', { numero: tome.numero }),
      collectionId,
      onAnnuler: livreId === null ? undefined : () => {
        setLivreAjoute(null)
        void rechercheSeries.retirerTome(collectionId, livreId)
      },
    })
  }

  // Une fiche sélectionnée affiche déjà le choix de la collection.
  const aucuneFicheChoisie = !recherche.livreExistant && !recherche.suggestionSelectionnee
  const seriesPrioritaires = modeAjout === 'recherche' && aucuneFicheChoisie
    && (rechercheSeries.estEnCoursRecherche || rechercheSeries.series.length > 0)

  // Dans une longue série, la confirmation s'affiche là où se trouvait le bouton d'ajout.
  const confirmationAjout = livreAjoute ? (
    <ConfirmationAjoutLivre {...livreAjoute} />
  ) : null

  const selecteurCollection = (
    <SelecteurCollectionAjoutLivre
      collectionIdInitiale={collectionIdSelectionnee}
      onCollectionIdChange={setCollectionIdSelectionnee}
    />
  )

  return (
    <MainView
      banniere={
        // Sur téléphone, l'en-tête porte déjà le titre.
        <Box visibleFrom="sm">
          <BannierePagePublique sansCadre titre={t('books.addTitle')} description={t('books.addDescription')} />
        </Box>
      }
      tailleContenu="lg"
      classeContenu="page-publique-main"
    >
      <Stack className="espace-utilisateur-shell" gap="lg">
        <Paper className="espace-utilisateur-carte" radius="xl" p={{ base: 0, sm: 'xl' }}>
          <Stack gap="md">
            {seriesPrioritaires ? null : confirmationAjout}

            <SegmentedControl
              value={modeAjout}
              onChange={(valeur) => setModeAjout(valeur as ModeAjoutLivre)}
              radius="xl"
              color="forest.9"
              className="ajout-livre-selecteur-mode"
              data={[
                { value: 'recherche', label: t('books.searchMode') },
                { value: 'manuel', label: t('books.manualMode') },
              ]}
            />

            {modeAjout === 'recherche' ? (
              <PanneauRechercheLivre
                collectionId={collectionIdAffiche}
                estEnCoursCreation={estEnCoursCreation}
                estEnCoursAjoutExistant={estEnCoursAjoutExistant}
                estEnCoursRecherche={recherche.estEnCoursRecherche}
                estEnCoursSuggestion={recherche.estEnCoursSuggestion}
                livreExistant={recherche.livreExistant}
                livreExistantInstantane={recherche.livreExistantInstantane}
                onAjouterLivreExistant={ajouterLivreExistantALaCollection}
                onChoisirSerie={(nom) => {
                  livreVenantDuScannerRef.current = false
                  recherche.changerTermeRecherche(nom)
                  void rechercher(nom)
                }}
                onChoisirSuggestion={recherche.choisirSuggestion}
                onCompleterManuellement={() => {
                  setModeAjout('manuel')
                }}
                onCreerDepuisSelection={creerEtAjouter}
                onIsbnDetecte={(isbn) => {
                  void traiterIsbnDetecte(isbn)
                }}
                onRecherche={() => rechercher(recherche.termeRecherche)}
                onScannerOuvertChange={setScannerOuvert}
                onTermeRechercheChange={(nouveauTerme) => {
                  livreVenantDuScannerRef.current = false
                  setLivreAjoute(null)
                  recherche.changerTermeRecherche(nouveauTerme)
                  rechercheSeries.reinitialiser()
                }}
                panneauSeries={(
                  <PanneauSeriesLivres
                    confirmationAjout={confirmationAjout}
                    onAjouter={() => {
                      void ajouterTomesCoches()
                    }}
                    onAjouterTome={(serie, tome) => {
                      void ajouterTomeGlisse(serie, tome)
                    }}
                    recherche={rechercheSeries}
                    selecteurCollection={aucuneFicheChoisie ? selecteurCollection : null}
                  />
                )}
                propositionsSeries={rechercheSeries.propositions}
                scannerOuvert={scannerOuvert}
                suggestionSelectionnee={recherche.suggestionSelectionnee}
                suggestions={recherche.suggestions}
                suggestionsInstantanees={recherche.suggestionsInstantanees}
                termeRecherche={recherche.termeRecherche}
                valeursSelectionnees={recherche.valeurs}
                selecteurCollection={selecteurCollection}
              />
            ) : (
              <>
                {selecteurCollection}
                <FormulaireSaisieLivre
                  collectionId={collectionIdAffiche}
                  estEnCoursCreation={estEnCoursCreation}
                  estPreRempli={recherche.suggestionSelectionnee !== null}
                  imageCouverture={imageCouverture}
                  onImageCouvertureChange={setImageCouverture}
                  onSoumettre={creerEtAjouter}
                  onValeursChange={recherche.setValeurs}
                  valeurs={recherche.valeurs}
                />
              </>
            )}

            {recherche.messageErreur && !seriesPrioritaires ? (
              <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
                {recherche.messageErreur}
              </Alert>
            ) : null}

            {recherche.messageSucces && !seriesPrioritaires ? (
              <div aria-live="polite">
                <Text className="espace-utilisateur-succes">{recherche.messageSucces}</Text>
              </div>
            ) : null}
          </Stack>
        </Paper>
      </Stack>
    </MainView>
  )
}

export default AjouterLivreView
