import { ActionIcon, Menu } from '@mantine/core'
import { Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LiensInformationsSite from './LiensInformationsSite'

function MenuInformationsMobile() {
  const { t } = useTranslation()

  return (
    <Menu shadow="lg" width={250} position="bottom-end" offset={8} withinPortal={false}>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="forest"
          radius="xl"
          size="lg"
          className="menu-informations-mobile-bouton"
          aria-label={t('header.mobileInformationAriaLabel')}
        >
          <Info size={20} />
        </ActionIcon>
      </Menu.Target>

      <Menu.Dropdown className="header-menu-dropdown menu-informations-mobile-dropdown">
        <LiensInformationsSite />
      </Menu.Dropdown>
    </Menu>
  )
}

export default MenuInformationsMobile
