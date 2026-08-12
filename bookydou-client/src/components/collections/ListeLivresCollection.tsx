import { Button, Checkbox } from '@mantine/core'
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

function ListeLivresCollection({
  collectionId,
  livres,
  onLectureChange,
}: ListeLivresCollectionProps) {
  const { t } = useTranslation()

  return (
    <div className="collection-detail-tableau-wrapper">
      <table className="collection-detail-tableau">
        <caption className="visually-hidden">{t('collectionDetail.tableCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('collectionDetail.cover')}</th>
            <th scope="col">{t('books.fields.titre')}</th>
            <th scope="col">{t('books.fields.auteurTexte')}</th>
            <th scope="col">{t('books.fields.editeur')}</th>
            <th scope="col">{t('collectionDetail.publicationYear')}</th>
            <th scope="col">{t('collectionDetail.readStatus')}</th>
            <th scope="col">{t('collectionDetail.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {livres.map((livre) => (
            <tr key={livre.livreId}>
              <td className="collection-detail-tableau-colonne-image">
                <CouvertureLivre format="compact" imageUrl={livre.imageUrl} titre={livre.titre} />
              </td>
              <td>
                <span className="collection-detail-tableau-titre">{livre.titre}</span>
              </td>
              <td>{livre.auteurTexte}</td>
              <td>{livre.editeur || t('bookDetail.notProvided')}</td>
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
