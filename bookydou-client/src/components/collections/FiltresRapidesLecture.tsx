import { UnstyledButton } from '@mantine/core'
import { useTranslation } from 'react-i18next'

type FiltresRapidesLectureProps = {
  lecture: string | null
  onLectureChange: (lecture: string | null) => void
}

function FiltresRapidesLecture({ lecture, onLectureChange }: FiltresRapidesLectureProps) {
  const { t } = useTranslation()
  const choix = [
    { valeur: null, libelle: t('collectionDetail.allBooks') },
    { valeur: 'a-lire', libelle: t('collectionDetail.unreadBooks') },
    { valeur: 'lu', libelle: t('collectionDetail.readBooks') },
  ]

  return (
    <div className="filtres-rapides" role="group" aria-label={t('collectionDetail.readStatus')}>
      {choix.map(({ valeur, libelle }) => (
        <UnstyledButton
          key={libelle}
          className={`filtre-rapide${lecture === valeur ? ' filtre-rapide-actif' : ''}`}
          aria-pressed={lecture === valeur}
          onClick={() => onLectureChange(valeur)}
        >
          {libelle}
        </UnstyledButton>
      ))}
    </div>
  )
}

export default FiltresRapidesLecture
