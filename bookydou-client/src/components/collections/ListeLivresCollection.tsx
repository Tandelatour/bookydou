import { Button, Checkbox } from '@mantine/core'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from '../livres/CouvertureLivre'

type ListeLivresCollectionProps = {
  collectionId: number
  livres: CollectionLivreDto[]
  onLectureChange: (livreId: number, lu: boolean) => void
}

type CritereTri = 'titre' | 'auteurTexte' | 'editionNom'
type OrdreTri = 'ascendant' | 'descendant'

function ListeLivresCollection({
  collectionId,
  livres,
  onLectureChange,
}: ListeLivresCollectionProps) {
  const { t } = useTranslation()
  const [critereTri, setCritereTri] = useState<CritereTri>('titre')
  const [ordreTri, setOrdreTri] = useState<OrdreTri>('ascendant')

  const livresTries = useMemo(() => {
    return [...livres].sort((premierLivre, secondLivre) => {
      const premiereValeur = premierLivre[critereTri] ?? ''
      const secondeValeur = secondLivre[critereTri] ?? ''
      const comparaison = premiereValeur.localeCompare(secondeValeur, 'fr', {
        sensitivity: 'base',
      })

      return ordreTri === 'ascendant' ? comparaison : -comparaison
    })
  }, [critereTri, livres, ordreTri])

  function trierPar(prochainCritere: CritereTri) {
    if (prochainCritere === critereTri) {
      setOrdreTri((ordre) => ordre === 'ascendant' ? 'descendant' : 'ascendant')
      return
    }

    setCritereTri(prochainCritere)
    setOrdreTri('ascendant')
  }

  function ordreAccessiblePour(critere: CritereTri) {
    if (critere !== critereTri) {
      return 'none' as const
    }

    return ordreTri === 'ascendant' ? 'ascending' as const : 'descending' as const
  }

  return (
    <div className="collection-detail-tableau-wrapper">
      <table className="collection-detail-tableau">
        <caption className="visually-hidden">{t('collectionDetail.tableCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('collectionDetail.cover')}</th>
            <th scope="col" aria-sort={ordreAccessiblePour('titre')}>
              <button
                type="button"
                className="collection-detail-tableau-tri"
                onClick={() => trierPar('titre')}
              >
                {t('books.fields.titre')}
              </button>
            </th>
            <th scope="col" aria-sort={ordreAccessiblePour('auteurTexte')}>
              <button
                type="button"
                className="collection-detail-tableau-tri"
                onClick={() => trierPar('auteurTexte')}
              >
                {t('books.fields.auteurTexte')}
              </button>
            </th>
            <th scope="col">{t('books.fields.editeur')}</th>
            <th scope="col" aria-sort={ordreAccessiblePour('editionNom')}>
              <button
                type="button"
                className="collection-detail-tableau-tri"
                onClick={() => trierPar('editionNom')}
              >
                {t('books.fields.editionNom')}
              </button>
            </th>
            <th scope="col">{t('collectionDetail.publicationYear')}</th>
            <th scope="col">{t('collectionDetail.readStatus')}</th>
            <th scope="col">{t('collectionDetail.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {livresTries.map((livre) => (
            <tr key={livre.livreId}>
              <td className="collection-detail-tableau-colonne-image">
                <CouvertureLivre format="compact" imageUrl={livre.imageUrl} titre={livre.titre} />
              </td>
              <td>
                <span className="collection-detail-tableau-titre">{livre.titre}</span>
              </td>
              <td>{livre.auteurTexte}</td>
              <td>{livre.editeur || t('bookDetail.notProvided')}</td>
              <td>{livre.editionNom || t('bookDetail.notProvided')}</td>
              <td>{extraireAnneePublication(livre.datePublication) || t('bookDetail.notProvided')}</td>
              <td>
                <Checkbox
                  checked={livre.lu}
                  label={livre.lu ? t('collectionDetail.read') : t('collectionDetail.unread')}
                  onChange={(event) => {
                    onLectureChange(livre.livreId, event.currentTarget.checked)
                  }}
                />
              </td>
              <td>
                <Button
                  component={Link}
                  to={`/livres/${livre.livreId}?collectionId=${collectionId}`}
                  radius="xl"
                  variant="light"
                  color="forest"
                >
                  {t('collectionDetail.openBook')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ListeLivresCollection
