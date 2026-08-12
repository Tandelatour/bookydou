import { ActionIcon, Container, Flex, Group, Text, Tooltip, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import SelecteurLangue from '../entete/SelecteurLangue'

function PiedPageSite() {
  const { i18n, t } = useTranslation()
  const langueActive = i18n.resolvedLanguage === 'en' ? 'en' : 'fr'
  const { toggleColorScheme } = useMantineColorScheme()
  const themeActif = useComputedColorScheme('dark')
  const estThemeSombre = themeActif === 'dark'

  return (
    <footer className="site-footer">
      <Container size="xl">
        <Flex
          justify="space-between"
          align="center"
          gap="md"
          wrap="wrap"
          className="site-footer-inner"
        >
          <Text className="site-footer-note">{t('footer.alpha')}</Text>
          <Group gap="sm" className="site-footer-utilitaires">
            <Tooltip
              label={estThemeSombre ? t('header.switchToLightTheme') : t('header.switchToDarkTheme')}
            >
              <ActionIcon
                variant="light"
                color="forest"
                radius="xl"
                size="lg"
                className="site-footer-theme-button"
                aria-label={estThemeSombre ? t('header.switchToLightTheme') : t('header.switchToDarkTheme')}
                onClick={() => {
                  toggleColorScheme()
                }}
              >
                {estThemeSombre ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
              </ActionIcon>
            </Tooltip>

            <SelecteurLangue
              compacte
              langueActive={langueActive}
              libelle={t('header.languageLabel')}
              onChangerLangue={(langue) => {
                void i18n.changeLanguage(langue)
              }}
            />
          </Group>
        </Flex>
      </Container>
    </footer>
  )
}

export default PiedPageSite
