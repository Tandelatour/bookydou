import { Alert, Button, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom'
import MainView from './MainView'

function ErreurRouteView() {
  const erreur = useRouteError()
  const { t } = useTranslation()
  const message = extraireMessageErreur(erreur, t('routeError.unknown'))

  return (
    <MainView banniere={null} tailleContenu="md" classeContenu="page-content">
      <Paper radius="xl" shadow="sm" p="xl">
        <Stack gap="lg">
          <div>
            <Text className="section-kicker">{t('routeError.eyebrow')}</Text>
            <Title order={1}>{t('routeError.title')}</Title>
            <Text c="dimmed" mt="sm">
              {t('routeError.description')}
            </Text>
          </div>

          <Alert
            color="red"
            icon={<AlertTriangle aria-hidden="true" size={18} />}
            radius="lg"
            title={t('routeError.detailsTitle')}
            variant="light"
          >
            {message}
          </Alert>

          <Group>
            <Button component={Link} to="/" radius="xl" color="forest">
              {t('routeError.retryHome')}
            </Button>
            <Button component={Link} to="/collections/gestion" radius="xl" variant="light" color="forest">
              {t('routeError.retryCollections')}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </MainView>
  )
}

function extraireMessageErreur(erreur: unknown, messageParDefaut: string): string {
  if (isRouteErrorResponse(erreur)) {
    if (typeof erreur.data === 'string' && erreur.data.trim().length > 0) {
      return erreur.data
    }

    if (erreur.statusText) {
      return erreur.statusText
    }
  }

  if (erreur instanceof Error && erreur.message.trim().length > 0) {
    return erreur.message
  }

  return messageParDefaut
}

export default ErreurRouteView
