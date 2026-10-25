import { Button, Group, Paper, Stack, Tabs, Text } from '@mantine/core'
import { SiAndroid, SiApple } from '@icons-pack/react-simple-icons'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useInstallationPwa } from '../../hooks/useInstallationPwa'
import '../../styles/installation-pwa.css'

function InstallationPwa() {
  const { t } = useTranslation()
  const {
    estDejaInstallee,
    estIphone,
    installationAutomatiqueDisponible,
    peutAfficherInvitation,
    lancerInstallation,
  } = useInstallationPwa()
  const [etapesAffichees, setEtapesAffichees] = useState(false)

  if (!peutAfficherInvitation) return null

  return (
    <Paper className="installation-pwa" radius="lg" withBorder>

      <Group className="installation-pwa-ligne" align="stretch" gap="lg" wrap="nowrap">
        <div className="installation-pwa-apercu" aria-hidden="true">
          <img src="/imageSite/livreFond.webp" alt="" width={760} height={600} loading="lazy" decoding="async" />
        </div>
        <div className="installation-pwa-corps">
          <Group align="center" gap="lg" wrap="nowrap">
            <span className="installation-pwa-icone" aria-hidden="true"><Download size={20} /></span>
            <Stack gap={3} className="installation-pwa-contenu">
              <Text className="installation-pwa-titre">{t('pwa.installTitle')}</Text>
              <Tabs
                key={estIphone ? 'apple' : 'android'}
                defaultValue={estIphone ? 'apple' : 'android'}
                className="installation-pwa-onglets"
              >
                <Tabs.List aria-label={t('pwa.platformsLabel')}>
                  <Tabs.Tab value="android" leftSection={<SiAndroid size={16} aria-hidden="true" />}>
                    {t('pwa.android')}
                  </Tabs.Tab>
                  <Tabs.Tab value="apple" leftSection={<SiApple size={16} aria-hidden="true" />}>
                    {t('pwa.apple')}
                  </Tabs.Tab>
                </Tabs.List>
                <Tabs.Panel value="android" className="installation-pwa-panneau">
                  {estDejaInstallee && !installationAutomatiqueDisponible ? (
                    <Text size="sm" className="installation-pwa-description">{t('pwa.alreadyInstalled')}</Text>
                  ) : (
                    <>
                      <Text size="sm" className="installation-pwa-description">{t('pwa.installDescription')}</Text>
                      {/* Le bouton reste visible : sans proposition du navigateur, il affiche les étapes. */}
                      <Button
                        onClick={() => (installationAutomatiqueDisponible ? void lancerInstallation() : setEtapesAffichees(true))}
                        size="sm"
                        radius="xl"
                        color="forest"
                        className="installation-pwa-bouton"
                      >
                        {t('pwa.installButton')}
                      </Button>
                      {etapesAffichees && !installationAutomatiqueDisponible ? (
                        <ol className="installation-pwa-etapes">
                          <li>{t('pwa.androidStepMenu')}</li>
                          <li>{t('pwa.androidStepInstall')}</li>
                          <li>{t('pwa.androidStepConfirm')}</li>
                        </ol>
                      ) : null}
                    </>
                  )}
                </Tabs.Panel>
                <Tabs.Panel value="apple" className="installation-pwa-panneau">
                  <Text size="sm" className="installation-pwa-description">{t('pwa.iphoneInstructions')}</Text>
                </Tabs.Panel>
              </Tabs>
            </Stack>
          </Group>
        </div>
      </Group>
    </Paper>
  )
}

export default InstallationPwa
