import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import ModalAjoutLivresCollection from './ModalAjoutLivresCollection'
import ModalConfirmationCollection from './ModalConfirmationCollection'

type ModalesActionsLivresProps = {
  ajout: ComponentProps<typeof ModalAjoutLivresCollection>
  nombreLivresARetirer: number
  retraitEnCours: boolean
  onAnnulerRetrait: () => void
  onConfirmerRetrait: () => void
}

function ModalesActionsLivres({ ajout, nombreLivresARetirer, retraitEnCours, onAnnulerRetrait, onConfirmerRetrait }: ModalesActionsLivresProps) {
  const { t } = useTranslation()

  return (
    <>
      <ModalAjoutLivresCollection {...ajout} />
      <ModalConfirmationCollection
        ouverte={nombreLivresARetirer > 0}
        titre={t('collectionDetail.removeFromCollection')}
        message={t('collectionDetail.removeConfirm', { count: nombreLivresARetirer })}
        libelleConfirmation={t('collectionDetail.removeFromCollection')}
        actionEnCours={retraitEnCours}
        onFermer={onAnnulerRetrait}
        onConfirmer={onConfirmerRetrait}
      />
    </>
  )
}

export default ModalesActionsLivres
