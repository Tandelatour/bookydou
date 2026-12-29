import { ActionIcon, Popover, Tooltip } from '@mantine/core'
import { Filter } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { filtresInitiaux, type FiltresTableau } from '../../modeles/tableauLivresCollection'
import { aDesFiltresActifs, type OptionsFiltresLivres } from '../../utils/tableauLivresCollection'
import ChampsFiltresLivres from './ChampsFiltresLivres'
import PanneauFiltresMobile from './PanneauFiltresMobile'

type FiltresLivresCollectionProps = {
  filtres: FiltresTableau
  options: OptionsFiltresLivres
  estAffichageMobile: boolean
  nombreResultats: number
  onFiltresChange: (filtres: FiltresTableau) => void
}

function FiltresLivresCollection({ filtres, options, estAffichageMobile, nombreResultats, onFiltresChange }: FiltresLivresCollectionProps) {
  const { t } = useTranslation()
  const filtresActifs = aDesFiltresActifs(filtres)
  const champs = <ChampsFiltresLivres filtres={filtres} options={options} onFiltresChange={onFiltresChange} />

  if (estAffichageMobile) {
    return (
      <PanneauFiltresMobile filtresActifs={filtresActifs} nombreResultats={nombreResultats} onEffacer={() => onFiltresChange(filtresInitiaux)}>
        {champs}
      </PanneauFiltresMobile>
    )
  }

  return (
    <Popover width={340} position="bottom-start" shadow="md">
      <Popover.Target>
        <Tooltip label={t('collectionDetail.filters')}>
          <ActionIcon
            variant={filtresActifs ? 'filled' : 'light'}
            color="forest"
            radius="md"
            size="input-sm"
            aria-label={t('collectionDetail.filters')}
          >
            <Filter size={16} aria-hidden="true" />
          </ActionIcon>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown>{champs}</Popover.Dropdown>
    </Popover>
  )
}

export default FiltresLivresCollection
