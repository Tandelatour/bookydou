import type { CreerLivreApiDto, CreerLivreDto } from '../dto/livres/LivreDto'

export function extraireAnneePublication(datePublication: string | null | undefined): string | null {
  if (!datePublication) {
    return null
  }

  const date = new Date(datePublication)

  if (Number.isNaN(date.getTime())) {
    return null
  }

  return String(date.getUTCFullYear())
}

// Le serveur attend une date complète : une année seule devient le 1er janvier, un champ vide devient null.
export function convertirDatePublicationPourApi(datePublication: string | null | undefined): string | null {
  const valeur = (datePublication ?? '').trim()

  if (!valeur) {
    return null
  }

  return /^\d{4}$/.test(valeur) ? `${valeur}-01-01` : valeur
}

// Remplace l'année d'une date en conservant la date complète quand l'année ne change pas.
export function remplacerAnneePublication(datePublication: string, annee: number | null): string {
  if (annee === null) {
    return ''
  }

  return extraireAnneePublication(datePublication) === String(annee) ? datePublication : String(annee)
}

export function preparerLivrePourApi(donnees: CreerLivreDto): CreerLivreApiDto {
  return {
    ...donnees,
    isbn: donnees.isbn.trim() || null,
    titre: donnees.titre.trim(),
    auteurTexte: donnees.auteurTexte.trim(),
    description: donnees.description.trim(),
    editeur: donnees.editeur.trim(),
    editionNom: donnees.editionNom.trim(),
    tome: donnees.tome.trim(),
    imageUrl: donnees.imageUrl.trim(),
    datePublication: convertirDatePublicationPourApi(donnees.datePublication),
  }
}
