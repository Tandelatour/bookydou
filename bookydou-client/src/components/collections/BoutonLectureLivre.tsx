import { UnstyledButton } from '@mantine/core'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type BoutonLectureLivreProps = {
  lu: boolean
  compact?: boolean
  peutModifier: boolean
  onLectureChange: (lu: boolean) => void
}

// Pastille cliquable : un seul clic fait passer le livre de « Non lu » à « Lu » et inversement.
function BoutonLectureLivre({ lu, compact = false, peutModifier, onLectureChange }: BoutonLectureLivreProps) {
  const { t } = useTranslation()
  const libelle = lu ? t('collectionDetail.read') : t('collectionDetail.unread')

  return (
    <UnstyledButton
      className={`tableur-lecture${lu ? ' tableur-lecture-lu' : ''}${compact ? ' tableur-lecture-compacte' : ''}`}
      disabled={!peutModifier}
      aria-pressed={lu}
      title={peutModifier ? (lu ? t('collectionDetail.markUnread') : t('collectionDetail.markRead')) : undefined}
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
