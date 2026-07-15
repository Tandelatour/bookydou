import {
  Box,
  Button,
  Container,
  Flex,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { ArrowRight, LogIn, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import CarteFonctionnalite from '../components/accueil/CarteFonctionnalite'
import SelecteurLangue from '../components/entete/SelecteurLangue'
import { definitionsFonctionnalitesAccueil } from '../modeles/fonctionnalitesAccueil'
import '../styles/accueil.css'

function AccueilView() {
  const { i18n, t } = useTranslation()
  const langueActive = i18n.resolvedLanguage === 'en' ? 'en' : 'fr'

  return (
    <Box className="app-shell">
      <Paper component="header" radius={0} className="site-header">
        <Container size="xl" className="header-inner">
          <Flex justify="space-between" align="center" gap="md" wrap="wrap">
            <a className="brand" href="/" aria-label={t('header.homeAriaLabel')}>
              <img src="/imageSite/LogoBookydouBanner.svg" alt={t('header.logoAlt')} />
            </a>

            <Group gap="sm" className="header-actions">
              <Button
                component="a"
                href="#inscription"
                variant="light"
                color="forest"
                className="header-button"
                leftSection={<UserPlus size={18} aria-hidden="true" />}
                radius="xl"
                size="md"
              >
                {t('header.signUp')}
              </Button>
              <Button
                component="a"
                href="#connexion"
                variant="filled"
                color="forest"
                className="header-button"
                leftSection={<LogIn size={18} aria-hidden="true" />}
                radius="xl"
                size="md"
              >
                {t('header.signIn')}
              </Button>
            </Group>
          </Flex>
        </Container>
      </Paper>

      <Container component="main" size="xl" className="page-content">
        <Paper className="hero-shell" radius={32} shadow="md">
          <Stack gap="lg" align="center" className="hero-colonne-centree">
            <div className="hero-identite hero-identite-centree">
              <div className="hero-logo-support">
                <img
                  className="hero-logo"
                  src="/imageSite/LogoBookydouIconNoText.svg"
                  alt={t('header.logoAlt')}
                />
              </div>

              <Title order={1} className="hero-marque-titre">
                {t('meta.title')}
              </Title>
            </div>

            <Text size="lg" className="hero-description-principale hero-description-centree">
              {t('hero.description')}
            </Text>

            <Title order={2} className="hero-title hero-title-centre">
              {t('hero.title')}
            </Title>

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" className="hero-notes">
              <Paper className="hero-note" radius="xl" p="lg">
                <Text className="hero-note-label">{t('hero.cardSimpleLabel')}</Text>
                <Text className="hero-note-text">{t('hero.cardSimpleText')}</Text>
              </Paper>
              <Paper className="hero-note" radius="xl" p="lg">
                <Text className="hero-note-label">{t('hero.cardPracticalLabel')}</Text>
                <Text className="hero-note-text">{t('hero.cardPracticalText')}</Text>
              </Paper>
            </SimpleGrid>

            <Group gap="sm" className="hero-actions hero-actions-principales">
              <Button
                component="a"
                href="#fonctionnalites"
                size="xl"
                radius="xl"
                variant="default"
                color="forest"
                className="hero-action-button hero-action-button-secondaire"
              >
                {t('hero.secondaryCta')}
              </Button>
              <Button
                component="a"
                href="#inscription"
                size="xl"
                radius="xl"
                color="forest"
                className="hero-action-button hero-action-button-primaire"
                rightSection={<ArrowRight size={18} aria-hidden="true" />}
              >
                {t('hero.primaryCta')}
              </Button>
            </Group>
          </Stack>
        </Paper>

        <Paper className="image-traversante-shell" radius={28} shadow="sm">
          <Box className="image-traversante" aria-hidden="true" />
        </Paper>

        <Stack gap="lg" className="features-section" id="fonctionnalites">
          <div>
            <Text className="section-kicker">{t('features.sectionKicker')}</Text>
            <Title order={2} className="section-title">
              {t('features.sectionTitle')}
            </Title>
            <Text className="section-meta">{t('hero.badge')}</Text>
          </div>

          <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
            {definitionsFonctionnalitesAccueil.map((fonctionnalite) => (
              <CarteFonctionnalite
                key={fonctionnalite.cle}
                description={t(`features.items.${fonctionnalite.cle}.description`)}
                icone={fonctionnalite.icone}
                kicker={t(`features.items.${fonctionnalite.cle}.kicker`)}
                titre={t(`features.items.${fonctionnalite.cle}.title`)}
              />
            ))}
          </SimpleGrid>
        </Stack>

        <Paper className="image-traversante-shell image-traversante-shell-secondaire" radius={28} shadow="sm">
          <Box className="image-traversante image-traversante-secondaire" aria-hidden="true" />
        </Paper>
      </Container>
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
            <SelecteurLangue
              compacte
              langueActive={langueActive}
              libelle={t('header.languageLabel')}
              onChangerLangue={(langue) => {
                void i18n.changeLanguage(langue)
              }}
            />
          </Flex>
        </Container>
      </footer>
    </Box>
  )
}

export default AccueilView
