import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type InterrupteurLectureProps = {
  lu: boolean
  onChange: (lu: boolean) => void
}

function InterrupteurLecture({ lu, onChange }: InterrupteurLectureProps) {
  const { t } = useTranslation()

  return (
    <div className="interrupteur-lecture" role="group" aria-label={t('bookDetail.readStatus')}>
      <button
        type="button"
        className={`interrupteur-lecture-option${lu ? '' : ' interrupteur-lecture-option-non-lu'}`}
        aria-pressed={!lu}
        onClick={() => lu && onChange(false)}
      >
        {t('bookDetail.unread')}
      </button>
      <button
        type="button"
        className={`interrupteur-lecture-option${lu ? ' interrupteur-lecture-option-lu' : ''}`}
        aria-pressed={lu}
        onClick={() => !lu && onChange(true)}
      >
        {lu ? <Check size={18} strokeWidth={2.4} aria-hidden="true" /> : null}
        {t('bookDetail.read')}
      </button>
    </div>
  )
}

export default InterrupteurLecture
