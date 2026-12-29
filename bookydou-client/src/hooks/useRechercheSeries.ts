import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ResultatRechercheSeriesDto, SerieLivresDto, TomeSerieDto } from '../dto/livres/SerieLivresDto'
import { ajouterLivresDansCollection } from '../services/collections'
import { proposerSeries, rechercherSeries } from '../services/series'
import { estIsbnValide } from '../utils/isbn'
import { convertirSuggestionEnLivre, preparerLivrePourApi } from '../utils/livres'

const DELAI_PROPOSITIONS_MS = 150
const LONGUEUR_MINIMALE_PROPOSITIONS = 3
const NOMBRE_MAX_COMPLEMENTS = 8
const DELAI_COMPLEMENT_MS = 2000

export function construireCleTome(serie: SerieLivresDto, tome: TomeSerieDto): string {
  return `${serie.nom}|${tome.numero}`
}

// Séries entières correspondant à la recherche, tomes cochés et ajout groupé dans la collection choisie.
export function useRechercheSeries(
  termeRecherche: string,
  collectionId: number | null,
  obtenirCollectionIdCible: () => Promise<number | null>,
) {
  const { t } = useTranslation()
  const [resultat, setResultat] = useState<ResultatRechercheSeriesDto | null>(null)
  const [propositions, setPropositions] = useState<string[]>([])
  const [clesCochees, setClesCochees] = useState<ReadonlySet<string>>(new Set())
  const [estEnCoursRecherche, setEstEnCoursRecherche] = useState(false)
  const [estEnCoursComplement, setEstEnCoursComplement] = useState(false)
  const [estEnCoursAjout, setEstEnCoursAjout] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const identifiantRechercheRef = useRef(0)
  const rechercheCouranteRef = useRef<{ terme: string, collectionId: number | null } | null>(null)

  function reinitialiser() {
    identifiantRechercheRef.current += 1
    rechercheCouranteRef.current = null
    setResultat(null)
    setClesCochees(new Set())
    setEstEnCoursRecherche(false)
    setEstEnCoursComplement(false)
    setMessageErreur(null)
  }

  async function lancerRecherche(terme: string) {
    const termeNettoye = terme.trim()
    reinitialiser()

    if (termeNettoye.length === 0 || estIsbnValide(termeNettoye.replace(/[\s-]/g, ''))) {
      return
    }

    const identifiant = identifiantRechercheRef.current
    setEstEnCoursRecherche(true)

    try {
      const collectionIdCible = collectionId ?? await obtenirCollectionIdCible().catch(() => null)
      const resultatRecherche = await rechercherSeries({ terme: termeNettoye, collectionId: collectionIdCible })
      if (identifiantRechercheRef.current === identifiant) {
        rechercheCouranteRef.current = { terme: termeNettoye, collectionId: collectionIdCible }
        setResultat(resultatRecherche)
        if (resultatRecherche.estPartiel) {
          void completerRecherche(termeNettoye, identifiant)
        }
      }
    }
    catch {
      // La recherche de livres à l'unité, lancée en même temps, affiche déjà son propre message.
    }
    finally {
      if (identifiantRechercheRef.current === identifiant) {
        setEstEnCoursRecherche(false)
      }
    }
  }

  // Un catalogue lent n'a pas répondu à temps : les tomes trouvés sont déjà affichés, les suivants s'ajoutent à leur arrivée.
  async function completerRecherche(terme: string, identifiant: number) {
    const estActuelle = () => identifiantRechercheRef.current === identifiant
    setEstEnCoursComplement(true)
    try {
      for (let essai = 0; essai < NOMBRE_MAX_COMPLEMENTS && estActuelle(); essai += 1) {
        await new Promise((resoudre) => window.setTimeout(resoudre, DELAI_COMPLEMENT_MS))
        if (!estActuelle()) {
          return
        }

        const collectionIdCourante = rechercheCouranteRef.current?.collectionId ?? null
        const resultatComplete = await rechercherSeries({ terme, collectionId: collectionIdCourante })
        if (estActuelle() && rechercheCouranteRef.current?.collectionId === collectionIdCourante) {
          setResultat(resultatComplete)
          if (!resultatComplete.estPartiel) {
            return
          }
        }
      }
    }
    catch {
      // Les premiers résultats restent affichés, avec la mention qu'ils sont peut-être incomplets.
    }
    finally {
      if (estActuelle()) {
        setEstEnCoursComplement(false)
      }
    }
  }

  // Changer de collection ne change pas les séries, seulement les tomes déjà présents.
  useEffect(() => {
    const recherche = rechercheCouranteRef.current
    if (!recherche || collectionId === null || recherche.collectionId === collectionId) {
      return
    }

    const identifiant = identifiantRechercheRef.current
    rechercheCouranteRef.current = { ...recherche, collectionId }
    rechercherSeries({ terme: recherche.terme, collectionId }).then(
      (resultatRecherche) => {
        if (identifiantRechercheRef.current === identifiant && rechercheCouranteRef.current?.collectionId === collectionId) {
          setResultat(resultatRecherche)
        }
      },
      () => {
        if (identifiantRechercheRef.current === identifiant) {
          setMessageErreur(t('books.series.refreshError'))
        }
      },
    )
  }, [collectionId, resultat, t])

  useEffect(() => {
    const terme = termeRecherche.trim()
    if (terme.length < LONGUEUR_MINIMALE_PROPOSITIONS || /^[\d\s-]+$/.test(terme)) {
      setPropositions([])
      return
    }

    let estAbandonnee = false
    const temporisation = window.setTimeout(() => {
      void proposerSeries(terme).then((noms) => {
        if (!estAbandonnee) {
          setPropositions(noms)
        }
      })
    }, DELAI_PROPOSITIONS_MS)

    return () => {
      estAbandonnee = true
      window.clearTimeout(temporisation)
    }
  }, [termeRecherche])

  function cocherTomes(serie: SerieLivresDto, tomes: TomeSerieDto[], cocher: boolean) {
    setClesCochees((clesActuelles) => {
      const cles = new Set(clesActuelles)
      for (const tome of tomes) {
        const cle = construireCleTome(serie, tome)
        if (cocher) {
          cles.add(cle)
        }
        else {
          cles.delete(cle)
        }
      }
      return cles
    })
  }

  const series = resultat?.series ?? []
  const tomesAAjouter = series.flatMap((serie) => serie.tomes.filter((tome) => (
    tome.livreIdDansCollection === null && clesCochees.has(construireCleTome(serie, tome))
  )))

  async function enregistrerTomes(collectionIdCible: number, tomes: TomeSerieDto[]) {
    await ajouterLivresDansCollection(
      collectionIdCible,
      tomes.map((tome) => preparerLivrePourApi(convertirSuggestionEnLivre(tome.livre))),
    )
  }

  // La collection vient de changer : si la relecture échoue, l'ajout reste réussi.
  async function relireSeries(collectionIdCible: number) {
    const recherche = rechercheCouranteRef.current
    const identifiant = identifiantRechercheRef.current
    if (!recherche) {
      return
    }

    const resultatActualise = await rechercherSeries({ terme: recherche.terme, collectionId: collectionIdCible }).catch(() => null)
    if (identifiantRechercheRef.current === identifiant) {
      if (resultatActualise) {
        setResultat(resultatActualise)
      }
      else {
        reinitialiser()
      }
    }
  }

  // Renvoie le nombre de livres ajoutés et leur collection, ou null si l'ajout n'a pas abouti.
  async function ajouterTomesCoches(): Promise<{ nombre: number, collectionId: number } | null> {
    if (estEnCoursAjout || tomesAAjouter.length === 0) {
      return null
    }

    setEstEnCoursAjout(true)
    setMessageErreur(null)

    try {
      const collectionIdCible = await obtenirCollectionIdCible()
      if (collectionIdCible === null) {
        setMessageErreur(t('books.addToCollectionError'))
        return null
      }

      const nombre = tomesAAjouter.length
      await enregistrerTomes(collectionIdCible, tomesAAjouter)
      setClesCochees(new Set())
      await relireSeries(collectionIdCible)

      return { nombre, collectionId: collectionIdCible }
    }
    catch (erreur) {
      setMessageErreur(erreur instanceof Error ? erreur.message : t('books.addToCollectionError'))
      return null
    }
    finally {
      setEstEnCoursAjout(false)
    }
  }

  return {
    series,
    estPartiel: resultat?.estPartiel ?? false,
    estEnCoursComplement,
    termeCorrige: resultat?.termeCorrige ?? null,
    propositions,
    clesCochees,
    nombreTomesAAjouter: tomesAAjouter.length,
    estEnCoursRecherche,
    estEnCoursAjout,
    messageErreur,
    lancerRecherche,
    reinitialiser,
    cocherTomes,
    ajouterTomesCoches,
  }
}
