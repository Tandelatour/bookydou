import { ActionIcon, Menu, Tooltip } from '@mantine/core'
import { Check, Grid2x2, LayoutGrid, Library, Rows3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export type ModeAffichageLivresCollection = 'liste' | 'cartesPetites' | 'cartesMoyennes' | 'sagas'

type SelecteurAffichageLivresCollectionProps = {
  modeAffichage: ModeAffichageLivresCollection
  onModeAffichageChange: (modeAffichage: ModeAffichageLivresCollection) => void
  variante?: 'boutons' | 'menu'
}

function SelecteurAffichageLivresCollection({
  modeAffichage,
  onModeAffichageChange,
  variante = 'boutons',
}: SelecteurAffichageLivresCollectionProps) {
  const { t } = useTranslation()

  if (variante === 'menu') {
    return (
      <>
        <Menu.Label>{t('collectionDetail.displayMode')}</Menu.Label>
        <Menu.Item
          leftSection={modeAffichage === 'liste' ? <Check size={14} aria-hidden="true" /> : <Rows3 size={14} aria-hidden="true" />}
          onClick={() => onModeAffichageChange('liste')}
        >
          {t('collectionDetail.listView')}
        </Menu.Item>
        <Menu.Item
          leftSection={modeAffichage === 'cartesPetites' ? <Check size={14} aria-hidden="true" /> : <Grid2x2 size={14} aria-hidden="true" />}
          onClick={() => onModeAffichageChange('cartesPetites')}
        >
          {t('collectionDetail.smallCards')}
        </Menu.Item>
        <Menu.Item
          leftSection={modeAffichage === 'cartesMoyennes' ? <Check size={14} aria-hidden="true" /> : <LayoutGrid size={14} aria-hidden="true" />}
          onClick={() => onModeAffichageChange('cartesMoyennes')}
        >
          {t('collectionDetail.mediumCards')}
        </Menu.Item>
        <Menu.Item
          leftSection={modeAffichage === 'sagas' ? <Check size={14} aria-hidden="true" /> : <Library size={14} aria-hidden="true" />}
          onClick={() => onModeAffichageChange('sagas')}
        >
          {t('sagas.view')}
        </Menu.Item>
        <Menu.Divider />
      </>
    )
  }

  return (
    <ActionIcon.Group className="collection-detail-selecteur-affichage" aria-label={t('collectionDetail.displayMode')}>
      <Tooltip label={t('collectionDetail.listView')}>
        <ActionIcon
          variant={modeAffichage === 'liste' ? 'filled' : 'light'}
          color="forest"
          radius="md"
          size="input-sm"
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
          radius="md"
          size="input-sm"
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
          radius="md"
          size="input-sm"
          aria-label={t('collectionDetail.mediumCards')}
          onClick={() => {
            onModeAffichageChange('cartesMoyennes')
          }}
        >
          <LayoutGrid size={16} aria-hidden="true" />
        </ActionIcon>
      </Tooltip>

      <Tooltip label={t('sagas.view')}>
        <ActionIcon
          variant={modeAffichage === 'sagas' ? 'filled' : 'light'}
          color="forest"
          radius="md"
          size="input-sm"
          aria-label={t('sagas.view')}
          onClick={() => {
            onModeAffichageChange('sagas')
          }}
        >
          <Library size={16} aria-hidden="true" />
        </ActionIcon>
      </Tooltip>
    </ActionIcon.Group>
  )
}

export default SelecteurAffichageLivresCollection
