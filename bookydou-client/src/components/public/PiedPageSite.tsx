import { ActionIcon, Container, Group, Text, Tooltip, useComputedColorScheme, useMantineColorScheme } from '@mantine/core'
import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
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
        <div className="site-footer-inner">
          <div className="site-footer-identite">
            <Text className="site-footer-copyright">{t('footer.alpha')}</Text>
            <Text className="site-footer-note">
              {t('footer.madeBy')}{' '}
              <a
                className="site-footer-lien"
                href="https://tanlatour.fr"
                target="_blank"
                rel="noreferrer"
              >
                {t('footer.author')}
              </a>
            </Text>
          </div>

          <nav
            className="site-footer-navigation"
            aria-label={t('footer.legalLinksAriaLabel')}
          >
            <Group gap="xs" className="site-footer-liens site-footer-liens-editoriaux">
              <Link className="site-footer-lien" to="/histoire-bookydou">
                {t('footer.links.bookydouStory')}
              </Link>
              <Link className="site-footer-lien" to="/a-propos">
                {t('footer.links.about')}
              </Link>
            </Group>

            <Group gap="xs" className="site-footer-liens site-footer-liens-legaux">
              <Link className="site-footer-lien" to="/plan-du-site">
                {t('footer.links.siteMap')}
              </Link>
              <Link className="site-footer-lien" to="/mentions-legales">
                {t('footer.links.legalNotice')}
              </Link>
              <Link className="site-footer-lien" to="/confidentialite">
                {t('footer.links.privacy')}
              </Link>
              <Link className="site-footer-lien" to="/cookies">
                {t('footer.links.cookies')}
              </Link>
            </Group>
          </nav>

          <Group gap="xs" className="site-footer-utilitaires">
            <Tooltip
              label={estThemeSombre ? t('header.switchToLightTheme') : t('header.switchToDarkTheme')}
            >
              <ActionIcon
                variant="light"
                color="forest"
                radius="xl"
                size="md"
                className="site-footer-theme-button"
                aria-label={estThemeSombre ? t('header.switchToLightTheme') : t('header.switchToDarkTheme')}
                onClick={() => {
                  toggleColorScheme()
                }}
              >
                {estThemeSombre ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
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
        </div>
      </Container>
    </footer>
  )
}

export default PiedPageSite
