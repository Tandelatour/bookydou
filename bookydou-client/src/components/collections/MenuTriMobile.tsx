import { ActionIcon, Menu } from '@mantine/core'
import { ArrowUpDown, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TriTableau } from '../../modeles/tableauLivresCollection'

type MenuTriMobileProps = {
  tri: TriTableau
  onTriChange: (tri: TriTableau) => void
}

const choixTri: { tri: TriTableau, cleLibelle: string }[] = [
  { tri: { columnAccessor: 'titre', direction: 'asc' }, cleLibelle: 'books.fields.titre' },
  { tri: { columnAccessor: 'auteurTexte', direction: 'asc' }, cleLibelle: 'books.fields.auteurTexte' },
  { tri: { columnAccessor: 'dateAjoutCollection', direction: 'desc' }, cleLibelle: 'collectionDetail.sortRecent' },
  { tri: { columnAccessor: 'note', direction: 'desc' }, cleLibelle: 'books.fields.note' },
]

function MenuTriMobile({ tri, onTriChange }: MenuTriMobileProps) {
  const { t } = useTranslation()

  return (
    <Menu withinPortal shadow="md" width={220} position="bottom-end">
      <Menu.Target>
        <ActionIcon variant="subtle" color="forest" radius="xl" size={44} aria-label={t('collectionDetail.sortBy')}>
          <ArrowUpDown size={19} aria-hidden="true" />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t('collectionDetail.sortBy')}</Menu.Label>
        {choixTri.map((choix) => {
          const actif = choix.tri.columnAccessor === tri.columnAccessor && choix.tri.direction === tri.direction
          return (
            <Menu.Item
              key={choix.tri.columnAccessor}
              aria-current={actif ? 'true' : undefined}
              rightSection={actif ? <Check size={16} aria-hidden="true" /> : null}
              onClick={() => onTriChange(choix.tri)}
            >
              {t(choix.cleLibelle)}
            </Menu.Item>
          )
        })}
      </Menu.Dropdown>
    </Menu>
  )
}

export default MenuTriMobile
