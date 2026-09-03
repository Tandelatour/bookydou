import { ActionIcon, Button, Group, Paper, Stack, Text } from '@mantine/core'
import { Apple, Download, Smartphone, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useInstallationPwa } from '../../hooks/useInstallationPwa'
import '../../styles/installation-pwa.css'

function InstallationPwa() {
  const { t } = useTranslation()
  const {
    estIphone,
    installationAutomatiqueDisponible,
    peutAfficherInvitation,
    fermerInvitation,
    lancerInstallation,
  } = useInstallationPwa()

  if (!peutAfficherInvitation) return null

  return (
    <Paper className="installation-pwa" radius="lg" withBorder>
      <Group align="center" gap="lg" wrap="nowrap">
        <span className="installation-pwa-icone" aria-hidden="true"><Download size={20} /></span>
        <Stack gap={3} className="installation-pwa-contenu">
          <Text className="installation-pwa-titre">{t('pwa.installTitle')}</Text>
          {estIphone ? (
            <Text size="sm" className="installation-pwa-description">{t('pwa.iphoneInstructions')}</Text>
          ) : (
            <Text size="sm" className="installation-pwa-description">{t('pwa.installDescription')}</Text>
          )}
          <Group gap="xs" className="installation-pwa-plateformes">
            <span className="installation-pwa-plateforme"><Smartphone size={16} aria-hidden="true" />{t('pwa.android')}</span>
            <span className="installation-pwa-plateforme"><Apple size={16} aria-hidden="true" />{t('pwa.iphone')}</span>
          </Group>
          {installationAutomatiqueDisponible ? (
            <Button onClick={() => void lancerInstallation()} size="sm" radius="xl" color="forest" className="installation-pwa-bouton">
              {t('pwa.installButton')}
            </Button>
          ) : null}
        </Stack>
        <ActionIcon variant="subtle" color="forest" radius="xl" aria-label={t('pwa.close')} onClick={fermerInvitation} className="installation-pwa-fermer">
          <X size={18} />
        </ActionIcon>
      </Group>
    </Paper>
  )
}

export default InstallationPwa
