import { Alert, Anchor } from '@mantine/core'
import { CircleCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

type ConfirmationAjoutLivreProps = {
  collectionId: number
  message: string
  onAnnuler?: () => void
}

function ConfirmationAjoutLivre({ collectionId, message, onAnnuler }: ConfirmationAjoutLivreProps) {
  const { t } = useTranslation()

  return (
    <Alert color="forest" icon={<CircleCheck size={18} aria-hidden="true" />} radius="xl" variant="light" aria-live="polite">
      {message}{' '}
      <Anchor component={Link} to={`/collections/${collectionId}`} c="forest" fw={700}>
        {t('books.viewCollection')}
      </Anchor>
      {onAnnuler ? (
        <>
          {' · '}
          <Anchor component="button" type="button" c="forest" fw={700} onClick={onAnnuler}>
            {t('books.series.undo')}
          </Anchor>
        </>
      ) : null}
    </Alert>
  )
}

export default ConfirmationAjoutLivre
