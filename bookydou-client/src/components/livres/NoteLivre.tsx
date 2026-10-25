import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type NoteLivreProps = {
  note: number | null
  onNoter: (note: number | null) => void
}

// Un appui sur une étoile donne la note ; un second appui sur la même étoile l'efface.
function NoteLivre({ note, onNoter }: NoteLivreProps) {
  const { t } = useTranslation()
  const valeur = note ?? 0

  return (
    <div className="note-livre" role="group" aria-label={t('bookDetail.myRating')}>
      {[1, 2, 3, 4, 5].map((etoile) => (
        <button
          key={etoile}
          type="button"
          className={`note-livre-etoile${etoile <= valeur ? ' note-livre-etoile-pleine' : ''}`}
          aria-label={t('bookDetail.rate', { note: etoile })}
          aria-pressed={etoile === valeur}
          onClick={() => onNoter(etoile === valeur ? null : etoile)}
        >
          <Star size={26} strokeWidth={1.5} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

export default NoteLivre
