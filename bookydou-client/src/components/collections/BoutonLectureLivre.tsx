import { UnstyledButton } from '@mantine/core'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type BoutonLectureLivreProps = {
  lu: boolean
  compact?: boolean
  onLectureChange: (lu: boolean) => void
}

// Pastille cliquable : un seul clic fait passer le livre de « Non lu » à « Lu » et inversement.
// Le statut est personnel : tout membre de la collection peut le changer, même en lecture seule.
function BoutonLectureLivre({ lu, compact = false, onLectureChange }: BoutonLectureLivreProps) {
  const { t } = useTranslation()
  const libelle = lu ? t('collectionDetail.read') : t('collectionDetail.unread')

  return (
    <UnstyledButton
      className={`tableur-lecture${lu ? ' tableur-lecture-lu' : ''}${compact ? ' tableur-lecture-compacte' : ''}`}
      aria-pressed={lu}
      title={lu ? t('collectionDetail.markUnread') : t('collectionDetail.markRead')}
      onClick={(evenement) => {
        evenement.stopPropagation()
        onLectureChange(!lu)
      }}
    >
      {lu ? <Check size={13} strokeWidth={2.6} aria-hidden="true" /> : <span className="tableur-lecture-pastille" aria-hidden="true" />}
      {compact ? <span className="visually-hidden">{libelle}</span> : libelle}
    </UnstyledButton>
  )
}

export default BoutonLectureLivre
