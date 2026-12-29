import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ModifierLivreDto } from '../dto/livres/LivreDto'
import { ErreurCollectionsApi, mettreEtatLectureCollection, recupererCollection } from '../services/collections'
import { ErreurLivresApi, modifierLivre, noterLivre, recupererLivre, televerserImageCouverture } from '../services/livres'
import { useSessionUtilisateur } from './useSessionUtilisateur'

type SaisieLivre = {
  fiche: ModifierLivreDto
  note: number | null
  // Null quand le livre est ouvert hors d'une collection : l'état de lecture dépend de la collection.
  lu: boolean | null
}

const saisieVide: SaisieLivre = {
  fiche: { titre: '', auteurTexte: '', description: '', editeur: '', editionNom: '', tome: '', imageUrl: '', datePublication: '' },
  note: null,
  lu: null,
}

function sansEspacesInutiles(fiche: ModifierLivreDto): ModifierLivreDto {
  return Object.fromEntries(Object.entries(fiche).map(([champ, valeur]) => [champ, valeur.trim()])) as ModifierLivreDto
}

export function useEditionLivre(livreId: number, collectionId: number | null) {
  const { t } = useTranslation()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [saisieEnregistree, setSaisieEnregistree] = useState(saisieVide)
  const [saisie, setSaisie] = useState(saisieVide)
  const [imageCouverture, setImageCouverture] = useState<File | null>(null)
  const [ficheModifiable, setFicheModifiable] = useState(true)
  const [chargement, setChargement] = useState(true)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  useEffect(() => {
    let annule = false

    async function chargerLivre() {
      setChargement(true)
      setMessageErreur(null)

      try {
        // Sans la collection, seul l'état de lecture manque : la fiche reste modifiable.
        const [livre, collection] = await Promise.all([
          recupererLivre(livreId),
          collectionId ? recupererCollection(collectionId).catch(() => null) : Promise.resolve(null),
        ])
        if (annule) return
        const saisieChargee: SaisieLivre = {
          fiche: {
            titre: livre.titre,
            auteurTexte: livre.auteurTexte,
            description: livre.description ?? '',
            editeur: livre.editeur ?? '',
            editionNom: livre.editionNom ?? '',
            tome: livre.tome ?? '',
            imageUrl: livre.imageUrl ?? '',
            datePublication: livre.datePublication ?? '',
          },
          note: livre.note,
          lu: collection?.livres.find((element) => element.livreId === livreId)?.lu ?? null,
        }
        setFicheModifiable(livre.peutModifier !== false)
        setSaisieEnregistree(saisieChargee)
        setSaisie(saisieChargee)
      }
      catch (erreur) {
        if (annule) return
        if (erreur instanceof ErreurLivresApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }
        setMessageErreur(erreur instanceof ErreurLivresApi ? erreur.message : t('bookEdit.loadError'))
      }
      finally {
        if (!annule) setChargement(false)
      }
    }

    void chargerLivre()
    return () => {
      annule = true
    }
  }, [actualiserUtilisateurConnecte, collectionId, livreId, t])

  async function enregistrer(): Promise<boolean> {
    setEnregistrementEnCours(true)
    setMessageErreur(null)

    try {
      await modifierLivre(livreId, sansEspacesInutiles(saisie.fiche))
      if (imageCouverture) await televerserImageCouverture(livreId, imageCouverture)
      if (saisie.note !== saisieEnregistree.note) await noterLivre(livreId, saisie.note)
      if (collectionId && saisie.lu !== null && saisie.lu !== saisieEnregistree.lu) {
        await mettreEtatLectureCollection(collectionId, livreId, { lu: saisie.lu })
      }
      return true
    }
    catch (erreur) {
      setMessageErreur(erreur instanceof ErreurLivresApi || erreur instanceof ErreurCollectionsApi ? erreur.message : t('bookEdit.saveError'))
      return false
    }
    finally {
      setEnregistrementEnCours(false)
    }
  }

  return {
    saisie,
    changerChamp: (champ: keyof ModifierLivreDto, valeur: string) => {
      setSaisie((precedente) => ({ ...precedente, fiche: { ...precedente.fiche, [champ]: valeur } }))
    },
    changerNote: (note: number | null) => setSaisie((precedente) => ({ ...precedente, note })),
    changerLecture: (lu: boolean) => setSaisie((precedente) => ({ ...precedente, lu })),
    imageCouverture,
    setImageCouverture,
    ficheModifiable,
    chargement,
    enregistrementEnCours,
    messageErreur,
    modificationsEnAttente: imageCouverture !== null || JSON.stringify(saisie) !== JSON.stringify(saisieEnregistree),
    enregistrer,
  }
}
