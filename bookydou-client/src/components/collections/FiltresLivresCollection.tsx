import { ActionIcon, Popover, Tooltip } from '@mantine/core'
import { Filter } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { aDesFiltresActifs } from '../../utils/tableauLivresCollection'
import ChampsFiltresLivres, { type ChampsFiltresLivresProps } from './ChampsFiltresLivres'

function FiltresLivresCollection(proprietes: ChampsFiltresLivresProps) {
  const { t } = useTranslation()

  return (
    <Popover width={340} position="bottom-start" shadow="md">
      <Popover.Target>
        <Tooltip label={t('collectionDetail.filters')}>
          <ActionIcon
            variant={aDesFiltresActifs(proprietes.filtres) ? 'filled' : 'light'}
            color="forest"
            radius="md"
            size="input-sm"
            aria-label={t('collectionDetail.filters')}
          >
            <Filter size={16} aria-hidden="true" />
          </ActionIcon>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown><ChampsFiltresLivres {...proprietes} /></Popover.Dropdown>
    </Popover>
  )
}

export default FiltresLivresCollection
