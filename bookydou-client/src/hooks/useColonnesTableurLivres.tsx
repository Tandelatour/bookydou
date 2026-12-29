import { UnstyledButton } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import BoutonLectureLivre from '../components/collections/BoutonLectureLivre'
import MicroCouvertureLivre from '../components/collections/MicroCouvertureLivre'
import type { CollectionLivreDto } from '../dto/collections/CollectionDto'
import type { ChampEditable, ColonneTableur } from '../modeles/tableauLivresCollection'
import { extraireAnneePublication } from '../utils/livres'
import { formaterDateCourte } from '../utils/tableauLivresCollection'

type ParametresColonnesTableur = {
  onOuvrirLivre: (livre: CollectionLivreDto) => void
  onLectureChange: (livre: CollectionLivreDto, lu: boolean) => void
}

// Colonnes de données du tableau ; la sélection et les actions sont gérées par le tableau lui-même.
export function useColonnesTableurLivres({ onOuvrirLivre, onLectureChange }: ParametresColonnesTableur): ColonneTableur[] {
  const { t } = useTranslation()

  const colonneTexte = (champ: ChampEditable, libelle: string, largeur: string): ColonneTableur => ({
    cle: champ,
    libelle,
    largeur,
    triable: true,
    champEditable: champ,
    rendu: (livre) => livre[champ] ?? '',
  })

  const colonneTitre: ColonneTableur = { ...colonneTexte('titre', t('books.fields.titre'), 'auto'), rendu: (livre) => <span className="tableur-titre">{livre.titre}</span> }

  return [
    {
      cle: 'imageUrl',
      libelle: t('collectionDetail.cover'),
      libelleMasque: true,
      largeur: '3.5rem',
      alignement: 'center',
      rendu: (livre) => (
        <UnstyledButton className="tableur-couverture" onClick={() => onOuvrirLivre(livre)} aria-label={t('collectionDetail.openBook')}>
          <MicroCouvertureLivre livreId={livre.livreId} imageUrl={livre.imageUrl} titre={livre.titre} />
        </UnstyledButton>
      ),
    },
    colonneTitre,
    colonneTexte('auteurTexte', t('books.fields.auteurTexte'), '13rem'),
    colonneTexte('editeur', t('books.fields.editeur'), '11rem'),
    colonneTexte('editionNom', t('books.fields.editionNom'), '9rem'),
    colonneTexte('tome', t('books.fields.tome'), '6rem'),
    {
      ...colonneTexte('datePublication', t('collectionDetail.publicationYear'), '5.5rem'),
      alignement: 'right',
      rendu: (livre) => extraireAnneePublication(livre.datePublication) ?? '',
    },
    {
      cle: 'lu',
      libelle: t('collectionDetail.readStatus'),
      largeur: '7rem',
      triable: true,
      rendu: (livre) => <BoutonLectureLivre lu={livre.lu} onLectureChange={(lu) => onLectureChange(livre, lu)} />,
    },
    { cle: 'isbn', libelle: t('books.fields.isbn'), largeur: '9rem', triable: true, rendu: (livre) => livre.isbn },
    { ...colonneTexte('note', t('books.fields.note'), '4.5rem'), alignement: 'right' },
    { cle: 'genres', libelle: t('collectionDetail.genres'), largeur: '11rem', triable: true, rendu: (livre) => livre.genres.join(', ') },
    {
      cle: 'dateAjoutCollection',
      libelle: t('collectionDetail.addedAt'),
      largeur: '7rem',
      alignement: 'right',
      triable: true,
      rendu: (livre) => livre.dateAjoutCollection ? formaterDateCourte(livre.dateAjoutCollection) : '',
    },
  ]
}
