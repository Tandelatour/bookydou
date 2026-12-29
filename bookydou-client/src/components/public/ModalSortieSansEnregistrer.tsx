import { useTranslation } from 'react-i18next'
import ModalConfirmationCollection from '../collections/ModalConfirmationCollection'

type ModalSortieSansEnregistrerProps = {
  ouverte: boolean
  onQuitter: () => void
  onRester: () => void
}

function ModalSortieSansEnregistrer({ ouverte, onQuitter, onRester }: ModalSortieSansEnregistrerProps) {
  const { t } = useTranslation()

  return (
    <ModalConfirmationCollection
      ouverte={ouverte}
      titre={t('formulaire.leaveTitle')}
      message={t('formulaire.leaveMessage')}
      libelleConfirmation={t('formulaire.leaveConfirm')}
      onFermer={onRester}
      onConfirmer={onQuitter}
    />
  )
}

export default ModalSortieSansEnregistrer
