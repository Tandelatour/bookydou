import { TextInput } from '@mantine/core'
import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { FiltresTableau, TriTableau } from '../../modeles/tableauLivresCollection'
import FiltresRapidesLecture from './FiltresRapidesLecture'
import MenuTriMobile from './MenuTriMobile'

type BarreOutilsMobileProps = {
  recherche: string
  filtres: FiltresTableau
  tri: TriTableau
  boutonFiltres: ReactNode
  menuOptions: ReactNode
  onRechercheChange: (recherche: string) => void
  onFiltresChange: (filtres: FiltresTableau) => void
  onTriChange: (tri: TriTableau) => void
}

// La recherche reste accrochée en haut pendant le défilement ; les filtres rapides défilent avec la liste.
function BarreOutilsMobile({
  recherche,
  filtres,
  tri,
  boutonFiltres,
  menuOptions,
  onRechercheChange,
  onFiltresChange,
  onTriChange,
}: BarreOutilsMobileProps) {
  const { t } = useTranslation()

  return (
    <>
      <div className="bibliotheque-recherche-mobile">
        <TextInput
          type="search"
          enterKeyHint="search"
          leftSection={<Search size={18} aria-hidden="true" />}
          aria-label={t('collectionDetail.searchShort')}
          placeholder={t('collectionDetail.searchShort')}
          value={recherche}
          onChange={(evenement) => onRechercheChange(evenement.currentTarget.value)}
          radius="xl"
        />
        {boutonFiltres}
      </div>
      <div className="bibliotheque-choix-mobile">
        <FiltresRapidesLecture lecture={filtres.lecture} onLectureChange={(lecture) => onFiltresChange({ ...filtres, lecture })} />
        <MenuTriMobile tri={tri} onTriChange={onTriChange} />
        {menuOptions}
      </div>
    </>
  )
}

export default BarreOutilsMobile
