import { Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

type BanniereAccueilProps = {
  onVoirFonctionnalites: () => void
}

function BanniereAccueil({ onVoirFonctionnalites }: BanniereAccueilProps) {
  const { t } = useTranslation()

  return (
    <Paper className="hero-shell" radius="xl" shadow="md">
      <Stack gap="xl" align="stretch" className="hero-colonne-centree">
        <div className="hero-identite">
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

        <Text size="lg" className="hero-description-principale">
          {t('hero.description')}
        </Text>

        <Title order={3} size={"ms"} className="hero-title">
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

        <Group gap="sm" justify="center" className="hero-actions">
          <Button
            onClick={onVoirFonctionnalites}
            size="xl"
            radius="xl"
            variant="default"
            color="forest"
            className="hero-action-button hero-action-button-secondaire"
          >
            {t('hero.secondaryCta')}
          </Button>
          <Button
            component={Link}
            to="/inscription"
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
  )
}

export default BanniereAccueil
