import { ActionIcon, Group, Menu, Stack, Text, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import SelecteurLangue from '../entete/SelecteurLangue'

function LiensInformationsSite() {
  const { i18n, t } = useTranslation()
  const { toggleColorScheme } = useMantineColorScheme()
  const themeActif = useComputedColorScheme('dark')
  const estThemeSombre = themeActif === 'dark'
  const langueActive = i18n.resolvedLanguage === 'en' ? 'en' : 'fr'

  return (
    <>
      <Menu.Label>{t('footer.legalLinksAriaLabel')}</Menu.Label>
      <Stack gap={2}>
        <Menu.Item component={Link} to="/histoire-bookydou" className="header-menu-item">
          {t('footer.links.bookydouStory')}
        </Menu.Item>
        <Menu.Item component={Link} to="/a-propos" className="header-menu-item">
          {t('footer.links.about')}
        </Menu.Item>
        <Menu.Item component={Link} to="/plan-du-site" className="header-menu-item">
          {t('footer.links.siteMap')}
        </Menu.Item>
        <Menu.Item component={Link} to="/mentions-legales" className="header-menu-item">
          {t('footer.links.legalNotice')}
        </Menu.Item>
        <Menu.Item component={Link} to="/confidentialite" className="header-menu-item">
          {t('footer.links.privacy')}
        </Menu.Item>
        <Menu.Item component={Link} to="/cookies" className="header-menu-item">
          {t('footer.links.cookies')}
        </Menu.Item>
      </Stack>
      <Menu.Divider />
      <Group justify="space-between" px="xs" py={4}>
        <Text size="sm" className="menu-informations-mobile-libelle">{t('header.languageLabel')}</Text>
        <SelecteurLangue
          compacte
          langueActive={langueActive}
          libelle={t('header.languageLabel')}
          onChangerLangue={(langue) => {
            void i18n.changeLanguage(langue)
          }}
        />
        <ActionIcon
          variant="light"
          color="forest"
          radius="xl"
          aria-label={estThemeSombre ? t('header.switchToLightTheme') : t('header.switchToDarkTheme')}
          onClick={() => toggleColorScheme()}
        >
          {estThemeSombre ? <Sun size={17} /> : <Moon size={17} />}
        </ActionIcon>
      </Group>
    </>
  )
}

export default LiensInformationsSite

