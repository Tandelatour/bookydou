import { ActionIcon, Button, Menu, Tooltip } from '@mantine/core'
import { Check, Columns3, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ColonneAffichable } from '../../modeles/tableauLivresCollection'

type MenuColonnesTableauCollectionProps = {
  colonnes: ColonneAffichable[]
  onBasculerColonne: (cle: string) => void
  onReinitialiser: () => void
  compact?: boolean
}

function MenuColonnesTableauCollection({ colonnes, onBasculerColonne, onReinitialiser, compact = false }: MenuColonnesTableauCollectionProps) {
  const { t } = useTranslation()

  return (
    <div className="collection-tableau-colonnes">
      <Menu withinPortal shadow="md" position="bottom-start" closeOnItemClick={false}>
        <Menu.Target>
          {compact ? (
            <Tooltip label={t('collectionDetail.columns')}>
              <ActionIcon variant="light" color="forest" radius="md" size="input-sm" aria-label={t('collectionDetail.columns')}>
                <Columns3 size={16} aria-hidden="true" />
              </ActionIcon>
            </Tooltip>
          ) : (
            <Button variant="light" color="forest" radius="md" leftSection={<Columns3 size={16} aria-hidden="true" />}>
              {t('collectionDetail.columns')}
            </Button>
          )}
        </Menu.Target>
        <Menu.Dropdown>
          {colonnes.map((colonne) => (
            <Menu.Item
              key={colonne.cle}
              leftSection={colonne.visible ? <Check size={14} aria-hidden="true" /> : <span className="collection-tableau-menu-espace" />}
              onClick={() => onBasculerColonne(colonne.cle)}
            >
              {colonne.libelle}
            </Menu.Item>
          ))}
          <Menu.Divider />
          <Menu.Item leftSection={<RotateCcw size={14} aria-hidden="true" />} onClick={onReinitialiser}>
            {t('collectionDetail.resetColumns')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  )
}

export default MenuColonnesTableauCollection
