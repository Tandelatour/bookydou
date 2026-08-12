import { ActionIcon, Group, Tooltip } from '@mantine/core'
import { Grid2x2, LayoutGrid, Rows3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export type ModeAffichageLivresCollection = 'liste' | 'cartesPetites' | 'cartesMoyennes'

type SelecteurAffichageLivresCollectionProps = {
  modeAffichage: ModeAffichageLivresCollection
  onModeAffichageChange: (modeAffichage: ModeAffichageLivresCollection) => void
}

function SelecteurAffichageLivresCollection({
  modeAffichage,
  onModeAffichageChange,
}: SelecteurAffichageLivresCollectionProps) {
  const { t } = useTranslation()

  return (
    <Group gap="xs" className="collection-detail-selecteur-affichage" aria-label={t('collectionDetail.displayMode')}>
      <Tooltip label={t('collectionDetail.listView')}>
        <ActionIcon
          variant={modeAffichage === 'liste' ? 'filled' : 'light'}
          color="forest"
          radius="xl"
          size="lg"
          aria-label={t('collectionDetail.listView')}
          onClick={() => {
            onModeAffichageChange('liste')
          }}
        >
          <Rows3 size={16} aria-hidden="true" />
        </ActionIcon>
      </Tooltip>

      <Tooltip label={t('collectionDetail.smallCards')}>
        <ActionIcon
          variant={modeAffichage === 'cartesPetites' ? 'filled' : 'light'}
          color="forest"
          radius="xl"
          size="lg"
          aria-label={t('collectionDetail.smallCards')}
          onClick={() => {
            onModeAffichageChange('cartesPetites')
          }}
        >
          <Grid2x2 size={16} aria-hidden="true" />
        </ActionIcon>
      </Tooltip>

      <Tooltip label={t('collectionDetail.mediumCards')}>
        <ActionIcon
          variant={modeAffichage === 'cartesMoyennes' ? 'filled' : 'light'}
          color="forest"
          radius="xl"
          size="lg"
          aria-label={t('collectionDetail.mediumCards')}
          onClick={() => {
            onModeAffichageChange('cartesMoyennes')
          }}
        >
          <LayoutGrid size={16} aria-hidden="true" />
        </ActionIcon>
      </Tooltip>
    </Group>
  )
}

export default SelecteurAffichageLivresCollection
