import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CreerLivreDto, LivreDto, ResultatRechercheLivreDto, SuggestionLivreDto } from '../dto/livres/LivreDto'
import { ErreurLivresApi, rechercherLivre } from '../services/livres'
import { estIsbnValide } from '../utils/isbn'
import { useSessionUtilisateur } from './useSessionUtilisateur'

export const valeursInitialesLivre: CreerLivreDto = {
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

const LONGUEUR_MINIMALE_RECHERCHE_INSTANTANEE = 2
const DELAI_RECHERCHE_INSTANTANEE_MS = 250

// Recherche d'un livre à ajouter : recherche complète, suggestions instantanées et fiche en cours de saisie.
export function useRechercheAjoutLivre(rechercheInstantaneeActive: boolean) {
  const { t } = useTranslation()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [termeRecherche, setTermeRecherche] = useState('')
  const [valeurs, setValeurs] = useState<CreerLivreDto>(valeursInitialesLivre)
  const [livreExistant, setLivreExistant] = useState<LivreDto | null>(null)
  const [livreExistantInstantane, setLivreExistantInstantane] = useState<LivreDto | null>(null)
  const [suggestions, setSuggestions] = useState<SuggestionLivreDto[]>([])
  const [suggestionsInstantanees, setSuggestionsInstantanees] = useState<SuggestionLivreDto[]>([])
  const [suggestionSelectionnee, setSuggestionSelectionnee] = useState<SuggestionLivreDto | null>(null)
  const [estEnCoursRecherche, setEstEnCoursRecherche] = useState(false)
  const [estEnCoursSuggestion, setEstEnCoursSuggestion] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [messageSucces, setMessageSucces] = useState<string | null>(null)
  const cacheRechercheRef = useRef(new Map<string, ResultatRechercheLivreDto>())
  const identifiantRechercheInstantaneeRef = useRef(0)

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
      note: null,
    })
  }

  function reinitialiserSuggestionsInstantanees() {
    setLivreExistantInstantane(null)
    setSuggestionsInstantanees([])
  }

  function reinitialiserResultats(reinitialiserValeurs = false) {
    setLivreExistant(null)
    setSuggestions([])
    setSuggestionSelectionnee(null)
    reinitialiserSuggestionsInstantanees()

    if (reinitialiserValeurs) {
      setValeurs(valeursInitialesLivre)
    }
  }

  async function recupererResultatRecherche(terme: string, estAutocompletion = false): Promise<ResultatRechercheLivreDto> {
    const termeNettoye = terme.trim()
    const cleRecherche = `${estAutocompletion ? 'auto' : 'complete'}:${termeNettoye.toLocaleLowerCase()}`
    const resultatEnCache = cacheRechercheRef.current.get(cleRecherche)

    if (resultatEnCache) {
      return resultatEnCache
    }

    const resultat = await rechercherLivre({ terme: termeNettoye, estAutocompletion })
    cacheRechercheRef.current.set(cleRecherche, resultat)
    return resultat
  }

  function messageResultatRecherche(resultat: ResultatRechercheLivreDto) {
    if (resultat.suggestions.length === 0 && !resultat.brouillon) {
      return t('books.searchNoResults')
    }

    if (!resultat.brouillon) {
      return t('books.searchChooseSuggestion')
    }

    return resultat.suggestions.length > 1 ? t('books.searchSuggestionsFound') : t('books.searchPrefilled')
  }

  async function lancerRecherche(termeForce?: string) {
    const termeRechercheEffectif = termeForce ?? termeRecherche

    if (termeRechercheEffectif.trim().length === 0) {
      setMessageErreur(t('books.searchMissingTerm'))
      return
    }

    // Un numéro seul qui n'est pas un ISBN valide vient presque toujours d'une faute de frappe.
    const numeroSaisi = termeRechercheEffectif.replace(/[\s-]/g, '')
    if (/^\d{8,13}[\dX]?$/i.test(numeroSaisi) && !estIsbnValide(numeroSaisi)) {
      setMessageSucces(null)
      setMessageErreur(t('books.searchInvalidIsbn', { count: numeroSaisi.length }))
      return
    }

    identifiantRechercheInstantaneeRef.current += 1
    setEstEnCoursSuggestion(false)
    setEstEnCoursRecherche(true)
    setMessageErreur(null)
    setMessageSucces(null)
    reinitialiserResultats()

    try {
      const resultat = await recupererResultatRecherche(termeRechercheEffectif)

      if (resultat.estExistant && resultat.livre) {
        setLivreExistant(resultat.livre)
        setMessageSucces(resultat.message ?? t('books.searchFoundExisting'))
        return
      }

      setSuggestions(resultat.suggestions)

      if (resultat.brouillon) {
        appliquerSuggestion(resultat.brouillon)
      }

      setMessageSucces(messageResultatRecherche(resultat))
    }
    catch (erreur) {
      if (erreur instanceof ErreurLivresApi && erreur.codeStatut === 401) {
        await actualiserUtilisateurConnecte()
        return
      }

      setMessageErreur(erreur instanceof ErreurLivresApi ? erreur.message : t('books.searchError'))
    }
    finally {
      setEstEnCoursRecherche(false)
    }
  }

  function changerTermeRecherche(nouveauTerme: string) {
    setTermeRecherche(nouveauTerme)
    setMessageErreur(null)
    setMessageSucces(null)
    reinitialiserResultats(suggestionSelectionnee !== null)
  }

  function choisirSuggestion(suggestion: SuggestionLivreDto) {
    appliquerSuggestion(suggestion)
    setMessageSucces(t('books.searchSuggestionApplied'))
  }

  // Remet l'écran à zéro pour enchaîner sur le livre suivant.
  function reinitialiserSaisie() {
    identifiantRechercheInstantaneeRef.current += 1
    setTermeRecherche('')
    setEstEnCoursSuggestion(false)
    reinitialiserResultats(true)
  }

  useEffect(() => {
    const termeNettoye = termeRecherche.trim()

    if (!rechercheInstantaneeActive || termeNettoye.length < LONGUEUR_MINIMALE_RECHERCHE_INSTANTANEE) {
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

        setLivreExistantInstantane(resultat.estExistant ? resultat.livre : null)
        setSuggestionsInstantanees(resultat.estExistant ? [] : resultat.suggestions)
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
  }, [actualiserUtilisateurConnecte, rechercheInstantaneeActive, termeRecherche])

  useEffect(() => () => {
    identifiantRechercheInstantaneeRef.current += 1
  }, [])

  return {
    termeRecherche,
    valeurs,
    setValeurs,
    livreExistant,
    livreExistantInstantane,
    suggestions,
    suggestionsInstantanees,
    suggestionSelectionnee,
    estEnCoursRecherche,
    estEnCoursSuggestion,
    messageErreur,
    setMessageErreur,
    messageSucces,
    setMessageSucces,
    lancerRecherche,
    changerTermeRecherche,
    choisirSuggestion,
    reinitialiserSaisie,
  }
}
