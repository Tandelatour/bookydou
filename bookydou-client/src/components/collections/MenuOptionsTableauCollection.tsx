import { ActionIcon, Menu } from '@mantine/core'
import { ALargeSmall, Check, Download, Ellipsis, Eraser, ListChecks, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAffichageMobile } from '../../hooks/useAffichageMobile'
import { taillesTypographieTableau, type TailleTypographieTableau } from '../../modeles/tableauLivresCollection'

type MenuOptionsTableauCollectionProps = {
  choixAffichageMenu?: ReactNode
  // Commence une sélection de livres, sans passer par l'appui long.
  onSelectionner?: () => void
  tailleTypographie: TailleTypographieTableau
  onTailleTypographieChange: (taille: TailleTypographieTableau) => void
  onExporterCsv: () => void
  onReinitialiserAffichage: () => void
}

function MenuOptionsTableauCollection({
  choixAffichageMenu,
  onSelectionner,
  tailleTypographie,
  onTailleTypographieChange,
  onExporterCsv,
  onReinitialiserAffichage,
}: MenuOptionsTableauCollectionProps) {
  const { t } = useTranslation()
  const estAffichageMobile = useAffichageMobile()
  const iconeTaille = (taille: TailleTypographieTableau) => tailleTypographie === taille
    ? <Check size={14} aria-hidden="true" />
    : <ALargeSmall size={14} aria-hidden="true" />

  return (
    <div className="collection-tableau-actions-supplementaires">
      <Menu withinPortal shadow="md" position="bottom-end">
        <Menu.Target>
          {estAffichageMobile ? (
            <ActionIcon variant="subtle" color="forest" radius="xl" size={44} aria-label={t('collectionDetail.moreActions')}>
              <Ellipsis size={20} aria-hidden="true" />
            </ActionIcon>
          ) : (
            <ActionIcon variant="light" color="forest" radius="md" size="input-sm" aria-label={t('collectionDetail.moreActions')}>
              <SlidersHorizontal size={16} aria-hidden="true" />
            </ActionIcon>
          )}
        </Menu.Target>
        <Menu.Dropdown>
          {onSelectionner ? (
            <Menu.Item leftSection={<ListChecks size={14} aria-hidden="true" />} onClick={onSelectionner}>
              {t('collectionDetail.select')}
            </Menu.Item>
          ) : null}
          {choixAffichageMenu}
          <Menu.Item leftSection={<Download size={14} aria-hidden="true" />} onClick={onExporterCsv}>
            {t('collectionDetail.exportCsv')}
          </Menu.Item>
          <Menu.Divider />
          <Menu.Label>{t('collectionDetail.tableTextSize')}</Menu.Label>
          {taillesTypographieTableau.map(({ taille, cleLibelle }) => (
            <Menu.Item key={taille} leftSection={iconeTaille(taille)} onClick={() => onTailleTypographieChange(taille)}>
              {t(cleLibelle)}
            </Menu.Item>
          ))}
          <Menu.Divider />
          <Menu.Item leftSection={<Eraser size={14} aria-hidden="true" />} onClick={onReinitialiserAffichage}>
            {t('collectionDetail.resetDisplay')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  )
}

export default MenuOptionsTableauCollection
