import { Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import ApercuProduitAccueil from './ApercuProduitAccueil'

type BanniereAccueilProps = {
  onVoirFonctionnalites: () => void
}

function BanniereAccueil({ onVoirFonctionnalites }: BanniereAccueilProps) {
  const { t } = useTranslation()

  return (
    <Paper className="hero-shell" radius="lg">
      <div className="hero-grille">
        <Stack gap="lg" align="flex-start" className="hero-contenu">
          <Text className="hero-badge animation-entree animation-entree-1">{t('hero.badge')}</Text>

          <Title order={1} className="hero-title animation-entree animation-entree-2">
            {t('hero.title')}
          </Title>

          <Text size="lg" className="hero-description-principale animation-entree animation-entree-3">
            {t('hero.description')}
          </Text>

          <Group gap="md" className="hero-actions animation-entree animation-entree-4">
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
        </Stack>

        <div className="animation-entree animation-entree-apercu">
          <ApercuProduitAccueil />
        </div>
      </div>
    </Paper>
  )
}

export default BanniereAccueil
