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
