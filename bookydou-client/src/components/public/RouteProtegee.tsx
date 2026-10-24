import { Alert, Button, Stack } from '@mantine/core'
import { CircleAlert, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSessionUtilisateur } from '../../hooks/useSessionUtilisateur'
import EcranChargement, { DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS } from './EcranChargement'

type RouteProtegeeProps = {
  children: ReactNode
}

function RouteProtegee({ children }: RouteProtegeeProps) {
  const { t } = useTranslation()
  const { actualiserUtilisateurConnecte, erreurRestaurationSession, sessionChargee, utilisateurConnecte } = useSessionUtilisateur()

  if (!sessionChargee) {
    return <EcranChargement delaiMs={DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS} pleinEcran />
  }

  if (erreurRestaurationSession) {
    return (
      <Stack align="center" justify="center" mih="100svh" p="lg">
        <Alert color="yellow" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" maw={480}>
          {t('session.restoreError')}
        </Alert>
        <Button color="forest" leftSection={<RotateCcw size={17} aria-hidden="true" />} onClick={() => void actualiserUtilisateurConnecte()}>
          {t('session.retry')}
        </Button>
      </Stack>
    )
  }

  if (!utilisateurConnecte) {
    return <Navigate to="/connexion" replace />
  }

  return children
}

export default RouteProtegee
