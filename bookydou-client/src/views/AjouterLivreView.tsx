import { Alert, Paper, SegmentedControl, Stack, Stepper, Text } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import type { FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import FormulaireSaisieLivre from '../components/livres/FormulaireSaisieLivre'
import PanneauRechercheLivre from '../components/livres/PanneauRechercheLivre'
import SelecteurCollectionAjoutLivre from '../components/collections/SelecteurCollectionAjoutLivre'
import BannierePagePublique from '../components/public/BannierePagePublique'
import type { CreerLivreApiDto, CreerLivreDto, LivreDto, ResultatRechercheLivreDto, SuggestionLivreDto } from '../dto/livres/LivreDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import {
  ajouterLivreDansCollection,
  creerOuAjouterLivreDansCollection,
  recupererCollectionParDefaut,
} from '../services/collections'
import { ErreurLivresApi, creerLivre, rechercherLivre, televerserImageCouverture } from '../services/livres'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

const valeursInitiales: CreerLivreDto = {
  isbn: '',
  titre: '',
  auteurTexte: '',
  description: '',
  editeur: '',
  editionNom: '',
  tome: '',
  imageUrl: '',
  datePublication: '',
  note: null,
}

type ModeAjoutLivre = 'recherche' | 'manuel'

const LONGUEUR_MINIMALE_RECHERCHE_INSTANTANEE = 2
const DELAI_RECHERCHE_INSTANTANEE_MS = 250

function AjouterLivreView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [searchParams] = useSearchParams()
  const collectionId = searchParams.get('collectionId')
  const [collectionIdSelectionnee, setCollectionIdSelectionnee] = useState<number | null>(
    collectionId ? Number(collectionId) : null,
  )
  const [modeAjout, setModeAjout] = useState<ModeAjoutLivre>('recherche')
  const [termeRecherche, setTermeRecherche] = useState('')
  const [valeurs, setValeurs] = useState<CreerLivreDto>(valeursInitiales)
  const [livreExistant, setLivreExistant] = useState<LivreDto | null>(null)
  const [livreExistantInstantane, setLivreExistantInstantane] = useState<LivreDto | null>(null)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [messageSucces, setMessageSucces] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<SuggestionLivreDto[]>([])
  const [suggestionsInstantanees, setSuggestionsInstantanees] = useState<SuggestionLivreDto[]>([])
  const [suggestionSelectionnee, setSuggestionSelectionnee] = useState<SuggestionLivreDto | null>(null)
  const [imageCouverture, setImageCouverture] = useState<File | null>(null)
  const [estEnCoursRecherche, setEstEnCoursRecherche] = useState(false)
  const [estEnCoursSuggestion, setEstEnCoursSuggestion] = useState(false)
  const [estEnCoursCreation, setEstEnCoursCreation] = useState(false)
  const cacheRechercheRef = useRef(new Map<string, ResultatRechercheLivreDto>())
  const identifiantRechercheInstantaneeRef = useRef(0)
  const collectionIdAffiche = collectionIdSelectionnee?.toString() ?? null
  const etapeAjout = modeAjout === 'manuel'
    ? 2
    : suggestionSelectionnee || livreExistant
      ? 2
      : suggestions.length > 0 || estEnCoursRecherche
        ? 1
        : 0

  async function obtenirCollectionIdCible(): Promise<number | null> {
    if (collectionIdSelectionnee) {
      return collectionIdSelectionnee
    }

    const collectionParDefaut = await recupererCollectionParDefaut()
    setCollectionIdSelectionnee(collectionParDefaut.collectionId)
    return collectionParDefaut.collectionId
  }

  useEffect(() => {
    if (!collectionId) {
      return
    }

    setCollectionIdSelectionnee(Number(collectionId))
  }, [collectionId])

  function appliquerSuggestion(suggestion: SuggestionLivreDto) {
    setSuggestionSelectionnee(suggestion)
    setValeurs({
      ...suggestion,
      isbn: suggestion.isbn ?? '',
      description: suggestion.description ?? '',
      editeur: suggestion.editeur ?? '',
      editionNom: suggestion.editionNom ?? '',
      tome: suggestion.tome ?? '',
      imageUrl: suggestion.imageUrl ?? '',
      datePublication: suggestion.datePublication ?? '',
    })
  }

  function reinitialiserSuggestionsInstantanees() {
    setLivreExistantInstantane(null)
    setSuggestionsInstantanees([])
  }

  function reinitialiserResultatsRecherche(reinitialiserValeurs = false) {
    setLivreExistant(null)
    setSuggestions([])
    setSuggestionSelectionnee(null)
    reinitialiserSuggestionsInstantanees()

    if (reinitialiserValeurs) {
      setValeurs(valeursInitiales)
    }
  }

  async function recupererResultatRecherche(
    terme: string,
    estAutocompletion = false,
  ): Promise<ResultatRechercheLivreDto> {
    const termeNettoye = terme.trim()
    const cleRecherche = `${estAutocompletion ? 'auto' : 'complete'}:${termeNettoye.toLocaleLowerCase()}`
    const resultatEnCache = cacheRechercheRef.current.get(cleRecherche)

    if (resultatEnCache) {
      return resultatEnCache
    }

    const resultat = await rechercherLivre({
      terme: termeNettoye,
      estAutocompletion,
    })
    cacheRechercheRef.current.set(cleRecherche, resultat)
    return resultat
  }

  async function lancerRecherche(termeForce?: string) {
    const termeRechercheEffectif = termeForce ?? termeRecherche

    if (termeRechercheEffectif.trim().length === 0) {
      setMessageErreur(t('books.searchMissingTerm'))
      return
    }

    identifiantRechercheInstantaneeRef.current += 1
    setEstEnCoursSuggestion(false)
    setEstEnCoursRecherche(true)
    setMessageErreur(null)
    setMessageSucces(null)
    reinitialiserResultatsRecherche()

    try {
      const resultat = await recupererResultatRecherche(termeRechercheEffectif)

      if (resultat.estExistant && resultat.livre) {
        setLivreExistant(resultat.livre)
        setMessageSucces(resultat.message ?? t('books.searchFoundExisting'))
        return
      }

      if (resultat.suggestions.length > 0) {
        setSuggestions(resultat.suggestions)
      }

      if (resultat.brouillon) {
        appliquerSuggestion(resultat.brouillon)
      }

      if (!resultat.brouillon) {
        setMessageSucces(t('books.searchChooseSuggestion'))
        return
      }

      if (resultat.suggestions.length === 0 && !resultat.brouillon) {
        setMessageSucces(t('books.searchNoResults'))
        return
      }

      if (resultat.suggestions.length > 1) {
        setMessageSucces(t('books.searchSuggestionsFound'))
        return
      }

      setMessageSucces(t('books.searchPrefilled'))
    }
    catch (erreur) {
      if (erreur instanceof ErreurLivresApi && erreur.codeStatut === 401) {
        await actualiserUtilisateurConnecte()
        return
      }

      setMessageErreur(
        erreur instanceof ErreurLivresApi
          ? erreur.message
          : t('books.searchError'),
      )
    }
    finally {
      setEstEnCoursRecherche(false)
    }
  }

  useEffect(() => {
    if (modeAjout !== 'recherche') {
      identifiantRechercheInstantaneeRef.current += 1
      setEstEnCoursSuggestion(false)
      reinitialiserSuggestionsInstantanees()
      return
    }

    const termeNettoye = termeRecherche.trim()

    if (termeNettoye.length < LONGUEUR_MINIMALE_RECHERCHE_INSTANTANEE) {
      identifiantRechercheInstantaneeRef.current += 1
      setEstEnCoursSuggestion(false)
      reinitialiserSuggestionsInstantanees()
      return
    }

    const identifiantRecherche = identifiantRechercheInstantaneeRef.current + 1
    identifiantRechercheInstantaneeRef.current = identifiantRecherche

    const temporisation = window.setTimeout(async () => {
      setEstEnCoursSuggestion(true)

      try {
        const resultat = await recupererResultatRecherche(termeNettoye, true)

        if (identifiantRechercheInstantaneeRef.current !== identifiantRecherche) {
          return
        }

        if (resultat.estExistant && resultat.livre) {
          setLivreExistantInstantane(resultat.livre)
          setSuggestionsInstantanees([])
          return
        }

        setLivreExistantInstantane(null)
        setSuggestionsInstantanees(resultat.suggestions)
      }
      catch (erreur) {
        if (identifiantRechercheInstantaneeRef.current !== identifiantRecherche) {
          return
        }

        if (erreur instanceof ErreurLivresApi && erreur.codeStatut === 401) {
          void actualiserUtilisateurConnecte()
        }

        reinitialiserSuggestionsInstantanees()
      }
      finally {
        if (identifiantRechercheInstantaneeRef.current === identifiantRecherche) {
          setEstEnCoursSuggestion(false)
        }
      }
    }, DELAI_RECHERCHE_INSTANTANEE_MS)

    return () => {
      window.clearTimeout(temporisation)
    }
  }, [actualiserUtilisateurConnecte, modeAjout, termeRecherche])

  useEffect(() => () => {
    identifiantRechercheInstantaneeRef.current += 1
  }, [])

  async function ajouterLivreExistantALaCollection() {
    if (!livreExistant) {
      return
    }

    try {
      const collectionIdCible = await obtenirCollectionIdCible()

      if (!collectionIdCible) {
        return
      }

      await ajouterLivreDansCollection(collectionIdCible, { livreId: livreExistant.livreId })
      void navigate(`/collections/${collectionIdCible}`, { replace: true })
    }
    catch (erreur) {
      setMessageErreur(errorToMessage(erreur, t('books.addToCollectionError')))
    }
  }

  async function creerEtNaviguer(donnees: CreerLivreDto) {
    setEstEnCoursCreation(true)
    setMessageErreur(null)
    setMessageSucces(null)

    try {
      const donneesNettoyees: CreerLivreApiDto = {
        ...donnees,
        isbn: donnees.isbn.trim(),
        titre: donnees.titre.trim(),
        auteurTexte: donnees.auteurTexte.trim(),
        description: donnees.description.trim(),
        editeur: donnees.editeur.trim(),
        editionNom: donnees.editionNom.trim(),
        tome: donnees.tome.trim(),
        imageUrl: donnees.imageUrl.trim(),
        datePublication: donnees.datePublication.trim() || null,
      }

      const collectionIdCible = await obtenirCollectionIdCible()

      if (collectionIdCible) {
        const collection = await creerOuAjouterLivreDansCollection(collectionIdCible, donneesNettoyees)
        if (imageCouverture) {
          const isbnSansSeparateurs = donneesNettoyees.isbn.replace(/[\s-]/g, '')
          const livreAjoute = collection.livres.find((livre) => (
            livre.isbn.replace(/[\s-]/g, '') === isbnSansSeparateurs
          ))

          if (livreAjoute) {
            await televerserImageCouverture(livreAjoute.livreId, imageCouverture)
          }
        }
        void navigate(`/collections/${collectionIdCible}`, { replace: true })
        return
      }

      let livre = await creerLivre(donneesNettoyees)
      if (imageCouverture) {
        livre = await televerserImageCouverture(livre.livreId, imageCouverture)
      }
      void navigate(`/livres/${livre.livreId}`, { replace: true })
    }
    catch (erreur) {
      setMessageErreur(errorToMessage(erreur, t('books.createError')))
    }
    finally {
      setEstEnCoursCreation(false)
    }
  }

  async function soumettreLivre(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await creerEtNaviguer(valeurs)
  }

  async function traiterIsbnDetecte(isbn: string) {
    setModeAjout('recherche')
    setTermeRecherche(isbn)
    await lancerRecherche(isbn)
  }

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          titre={t('books.addTitle')}
          description={t('books.addDescription')}
        />
      }
      tailleContenu="lg"
      classeContenu="page-publique-main"
    >
      <Stack className="espace-utilisateur-shell" gap="lg">
        <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
          <Stack gap="md">
            <SelecteurCollectionAjoutLivre
              collectionIdInitiale={collectionIdSelectionnee}
              onCollectionIdChange={setCollectionIdSelectionnee}
            />

            <Stepper active={etapeAjout} className="ajout-livre-etapes" size="sm" aria-label={t('books.addTitle')}>
              <Stepper.Step label={t('books.steps.search')} />
              <Stepper.Step label={t('books.steps.verify')} />
              <Stepper.Step label={t('books.steps.add')} />
            </Stepper>

            <SegmentedControl
              value={modeAjout}
              onChange={(valeur) => {
                setModeAjout(valeur as ModeAjoutLivre)
              }}
              radius="xl"
              color="forest"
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
                estEnCoursRecherche={estEnCoursRecherche}
                estEnCoursSuggestion={estEnCoursSuggestion}
                livreExistant={livreExistant}
                livreExistantInstantane={livreExistantInstantane}
                onAjouterLivreExistant={ajouterLivreExistantALaCollection}
                onChoisirSuggestion={(suggestion) => {
                  appliquerSuggestion(suggestion)
                  setMessageSucces(t('books.searchSuggestionApplied'))
                }}
                onCompleterManuellement={() => {
                  setModeAjout('manuel')
                }}
                onCreerDepuisSelection={async () => {
                  await creerEtNaviguer(valeurs)
                }}
                onIsbnDetecte={(isbn) => {
                  void traiterIsbnDetecte(isbn)
                }}
                onRecherche={lancerRecherche}
                onTermeRechercheChange={(nouveauTerme) => {
                  setTermeRecherche(nouveauTerme)
                  setMessageErreur(null)
                  setMessageSucces(null)
                  reinitialiserResultatsRecherche(suggestionSelectionnee !== null)
                }}
                suggestionSelectionnee={suggestionSelectionnee}
                suggestions={suggestions}
                suggestionsInstantanees={suggestionsInstantanees}
                termeRecherche={termeRecherche}
                valeursSelectionnees={valeurs}
              />
            ) : (
              <FormulaireSaisieLivre
                collectionId={collectionIdAffiche}
                estEnCoursCreation={estEnCoursCreation}
                estPreRempli={suggestionSelectionnee !== null}
                imageCouverture={imageCouverture}
                onImageCouvertureChange={setImageCouverture}
                onSoumettre={soumettreLivre}
                onValeursChange={setValeurs}
                valeurs={valeurs}
              />
            )}

            {messageErreur ? (
              <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
                {messageErreur}
              </Alert>
            ) : null}

            {messageSucces ? (
              <div aria-live="polite">
                <Text className="espace-utilisateur-succes">{messageSucces}</Text>
              </div>
            ) : null}
          </Stack>
        </Paper>
      </Stack>
    </MainView>
  )
}

function errorToMessage(erreur: unknown, messageParDefaut: string) {
  return erreur instanceof ErreurLivresApi || erreur instanceof Error
    ? erreur.message
    : messageParDefaut
}

export default AjouterLivreView
