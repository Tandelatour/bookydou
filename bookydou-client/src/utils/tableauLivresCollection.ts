import type { CollectionDetailDto, CollectionLivreDto } from '../dto/collections/CollectionDto'
import type { LivreDto, ModifierLivreDto } from '../dto/livres/LivreDto'
import type { ChampEditable, FiltresTableau, FonctionTraduction, TriTableau } from '../modeles/tableauLivresCollection'
import { extraireAnneePublication } from './livres'

export function valeurVide() {
  return '—'
}

export function valeurLivre(livre: CollectionLivreDto, champ: ChampEditable) {
  const valeur = livre[champ]
  return valeur === null || valeur === '' ? valeurVide() : String(valeur)
}

export function construireModificationLivre(
  livre: CollectionLivreDto,
  champ: Exclude<ChampEditable, 'note'>,
  valeur: string,
): ModifierLivreDto {
  return {
    auteurTexte: champ === 'auteurTexte' ? valeur.trim() : livre.auteurTexte,
    datePublication: champ === 'datePublication' ? valeur.trim() : (livre.datePublication ?? ''),
    description: livre.description ?? '',
    editeur: champ === 'editeur' ? valeur.trim() : (livre.editeur ?? ''),
    editionNom: champ === 'editionNom' ? valeur.trim() : (livre.editionNom ?? ''),
    tome: champ === 'tome' ? valeur.trim() : (livre.tome ?? ''),
    imageUrl: livre.imageUrl ?? '',
    titre: champ === 'titre' ? valeur.trim() : livre.titre,
  }
}

// Reporte la version renvoyée par le serveur dans la collection affichée, sans recharger celle-ci.
export function reporterLivreModifie(collection: CollectionDetailDto, livreModifie: LivreDto): CollectionDetailDto {
  const { auteurTexte, dateCreation, datePublication, description, editeur, editionNom, imageUrl, note, peutModifier, tome, titre } = livreModifie

  return {
    ...collection,
    livres: collection.livres.map((livre) => (
      livre.livreId === livreModifie.livreId
        ? { ...livre, auteurTexte, dateCreationLivre: dateCreation, datePublication, description, editeur, editionNom, imageUrl, note, peutModifier, tome, titre }
        : livre
    )),
  }
}

export function filtrerLivres(livres: CollectionLivreDto[], recherche: string, filtres: FiltresTableau) {
  const terme = normaliserTexte(recherche)

  return livres.filter((livre) => {
    const contenuRecherche = normaliserTexte([
      livre.titre,
      livre.auteurTexte,
      livre.isbn,
      livre.editeur,
      livre.editionNom,
      livre.tome,
      livre.genres.join(' '),
    ].join(' '))
    const annee = Number(extraireAnneePublication(livre.datePublication))

    return (!terme || contenuRecherche.includes(terme))
      && (!filtres.lecture || (filtres.lecture === 'lu' ? livre.lu : !livre.lu))
      && (filtres.auteurs.length === 0 || filtres.auteurs.includes(livre.auteurTexte))
      && (filtres.editeurs.length === 0 || filtres.editeurs.includes(livre.editeur ?? ''))
      && (filtres.editions.length === 0 || filtres.editions.includes(livre.editionNom ?? ''))
      && (filtres.tomes.length === 0 || filtres.tomes.includes(livre.tome ?? ''))
      && (filtres.genres.length === 0 || filtres.genres.some((genre) => livre.genres.includes(genre)))
      && (filtres.anneeMin === null || (!Number.isNaN(annee) && annee >= filtres.anneeMin))
      && (filtres.anneeMax === null || (!Number.isNaN(annee) && annee <= filtres.anneeMax))
      && (filtres.noteMin === null || ((livre.note ?? -1) >= filtres.noteMin))
      && (filtres.noteMax === null || ((livre.note ?? 6) <= filtres.noteMax))
  })
}

export function trierLivres(livres: CollectionLivreDto[], tri: TriTableau) {
  // Les nombres sont comparés comme des nombres : le tome 2 passe avant le tome 10.
  return [...livres].sort((premier, second) => {
    const premiereValeur = valeurTri(premier, tri.columnAccessor)
    const secondeValeur = valeurTri(second, tri.columnAccessor)
    const comparaison = typeof premiereValeur === 'number' && typeof secondeValeur === 'number'
      ? premiereValeur - secondeValeur
      : String(premiereValeur).localeCompare(String(secondeValeur), 'fr', { numeric: true, sensitivity: 'base' })

    return tri.direction === 'asc' ? comparaison : -comparaison
  })
}

function valeurTri(livre: CollectionLivreDto, colonne: keyof CollectionLivreDto | string) {
  if (colonne === 'datePublication') {
    return Number(extraireAnneePublication(livre.datePublication)) || 0
  }

  if (colonne === 'genres') {
    return livre.genres.join(', ')
  }

  const valeur = livre[colonne as keyof CollectionLivreDto]
  return typeof valeur === 'number' || typeof valeur === 'boolean' ? Number(valeur) : valeur ?? ''
}

export function construireOptions(livres: CollectionLivreDto[]) {
  return {
    auteurs: valeursUniques(livres.map((livre) => livre.auteurTexte)),
    editions: valeursUniques(livres.map((livre) => livre.editionNom ?? '')),
    editeurs: valeursUniques(livres.map((livre) => livre.editeur ?? '')),
    genres: valeursUniques(livres.flatMap((livre) => livre.genres)),
    tomes: valeursUniques(livres.map((livre) => livre.tome ?? '')),
  }
}

export type OptionsFiltresLivres = ReturnType<typeof construireOptions>

function valeursUniques(valeurs: string[]) {
  return [...new Set(valeurs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'))
}

function normaliserTexte(valeur: string) {
  return valeur.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function formaterDateCourte(valeur: string | null) {
  if (!valeur) {
    return valeurVide()
  }

  return new Intl.DateTimeFormat('fr-FR').format(new Date(valeur))
}

export function construireLignesCsvLivres(livres: CollectionLivreDto[], t: FonctionTraduction) {
  return livres.map((livre) => ({
    [t('books.fields.titre')]: livre.titre,
    [t('books.fields.auteurTexte')]: livre.auteurTexte,
    [t('books.fields.editeur')]: livre.editeur ?? '',
    [t('books.fields.editionNom')]: livre.editionNom ?? '',
    [t('books.fields.tome')]: livre.tome ?? '',
    [t('collectionDetail.publicationYear')]: extraireAnneePublication(livre.datePublication) ?? '',
    [t('collectionDetail.readStatus')]: livre.lu ? t('collectionDetail.read') : t('collectionDetail.unread'),
    [t('books.fields.isbn')]: livre.isbn ?? '',
    [t('books.fields.note')]: livre.note ?? '',
    [t('collectionDetail.addedAt')]: formaterDateCourte(livre.dateAjoutCollection),
  }))
}

export function aDesFiltresActifs(filtres: FiltresTableau) {
  return filtres.lecture !== null
    || filtres.auteurs.length > 0
    || filtres.editeurs.length > 0
    || filtres.editions.length > 0
    || filtres.tomes.length > 0
    || filtres.genres.length > 0
    || filtres.anneeMin !== null
    || filtres.anneeMax !== null
    || filtres.noteMin !== null
    || filtres.noteMax !== null
}

export function construireChipsFiltres(filtres: FiltresTableau, t: FonctionTraduction) {
  const chips: Array<{ cle: string, libelle: string, retirer: (filtresActuels: FiltresTableau) => FiltresTableau }> = []

  if (filtres.lecture) {
    chips.push({
      cle: 'lecture',
      libelle: `${t('collectionDetail.readStatus')} : ${filtres.lecture === 'lu' ? t('collectionDetail.read') : t('collectionDetail.unread')}`,
      retirer: (filtresActuels) => ({ ...filtresActuels, lecture: null }),
    })
  }

  for (const [cle, valeurs, libelle] of [
    ['auteurs', filtres.auteurs, t('books.fields.auteurTexte')],
    ['editeurs', filtres.editeurs, t('books.fields.editeur')],
    ['editions', filtres.editions, t('books.fields.editionNom')],
    ['tomes', filtres.tomes, t('books.fields.tome')],
    ['genres', filtres.genres, t('collectionDetail.genres')],
  ] as const) {
    if (valeurs.length > 0) {
      chips.push({
        cle,
        libelle: `${libelle} : ${valeurs.join(', ')}`,
        retirer: (filtresActuels) => ({ ...filtresActuels, [cle]: [] }),
      })
    }
  }

  if (filtres.anneeMin !== null || filtres.anneeMax !== null) {
    chips.push({
      cle: 'annee',
      libelle: `${t('collectionDetail.publicationYear')} : ${filtres.anneeMin ?? '…'}-${filtres.anneeMax ?? '…'}`,
      retirer: (filtresActuels) => ({ ...filtresActuels, anneeMin: null, anneeMax: null }),
    })
  }

  if (filtres.noteMin !== null || filtres.noteMax !== null) {
    chips.push({
      cle: 'note',
      libelle: `${t('books.fields.note')} : ${filtres.noteMin ?? '…'}-${filtres.noteMax ?? '…'}`,
      retirer: (filtresActuels) => ({ ...filtresActuels, noteMin: null, noteMax: null }),
    })
  }

  return chips
}

export function normaliserFiltresTableau(filtres: FiltresTableau): FiltresTableau {
  return {
    auteurs: Array.isArray(filtres.auteurs) ? filtres.auteurs : [],
    editions: Array.isArray(filtres.editions) ? filtres.editions : [],
    editeurs: Array.isArray(filtres.editeurs) ? filtres.editeurs : [],
    genres: Array.isArray(filtres.genres) ? filtres.genres : [],
    tomes: Array.isArray(filtres.tomes) ? filtres.tomes : [],
    lecture: typeof filtres.lecture === 'string' || filtres.lecture === null ? filtres.lecture : null,
    noteMax: typeof filtres.noteMax === 'number' ? filtres.noteMax : null,
    noteMin: typeof filtres.noteMin === 'number' ? filtres.noteMin : null,
    anneeMax: typeof filtres.anneeMax === 'number' ? filtres.anneeMax : null,
    anneeMin: typeof filtres.anneeMin === 'number' ? filtres.anneeMin : null,
  }
}

