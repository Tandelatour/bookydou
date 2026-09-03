import { Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import ApercuProduitAccueil from './ApercuProduitAccueil'
import InstallationPwa from '../pwa/InstallationPwa'

type BanniereAccueilProps = {
  onVoirFonctionnalites: () => void
}

function BanniereAccueil({ onVoirFonctionnalites }: BanniereAccueilProps) {
  const { t } = useTranslation()

  return (
    <Paper className="hero-shell" radius="lg">
      <div className="hero-grille">
        <Stack gap="lg" align="flex-start" className="hero-contenu">
          <Text className="hero-badge">{t('hero.badge')}</Text>

          <Title order={1} className="hero-title">
            {t('hero.title')}
          </Title>

          <Text size="lg" className="hero-description-principale">
            {t('hero.description')}
          </Text>

          <Group gap="md" className="hero-actions">
            <Button
              component={Link}
              to="/inscription"
              size="lg"
              radius="xl"
              color="forest"
              className="hero-action-button hero-action-button-primaire"
            >
              {t('hero.primaryCta')}
            </Button>
            <Button
              onClick={onVoirFonctionnalites}
              size="lg"
              radius="xl"
              variant="subtle"
              color="forest"
              className="hero-action-button hero-action-button-secondaire"
            >
              {t('hero.secondaryCta')}
            </Button>
          </Group>
          <InstallationPwa />
        </Stack>

        <ApercuProduitAccueil />
      </div>
    </Paper>
  )
}

export default BanniereAccueil
