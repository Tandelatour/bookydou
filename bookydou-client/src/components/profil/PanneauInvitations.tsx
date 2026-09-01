import { Alert, Badge, Button, Group, Loader, Menu, Modal, Paper, Stack, Text } from '@mantine/core'
import { Bell, CircleAlert } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { InvitationCollectionDto } from '../../dto/collections/CollectionDto'
import { ErreurCollectionsApi, invaliderCacheCollections, listerInvitationsCollections, traiterInvitationCollection } from '../../services/collections'

function PanneauInvitations() {
  const { t } = useTranslation()
  const [ouvert, setOuvert] = useState(false)
  const [invitations, setInvitations] = useState<InvitationCollectionDto[]>([])
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [invitationEnCours, setInvitationEnCours] = useState<number | null>(null)

  const chargerInvitations = useCallback(async function chargerInvitations() {
    setChargement(true)
    try { setInvitations(await listerInvitationsCollections()) }
    catch (erreur) { setMessageErreur(erreur instanceof ErreurCollectionsApi ? erreur.message : t('collectionInvitations.loadError')) }
    finally { setChargement(false) }
  }, [t])

  async function traiter(invitationId: number, accepter: boolean) {
    setInvitationEnCours(invitationId)
    try {
      await traiterInvitationCollection(invitationId, accepter)
      invaliderCacheCollections()
      setInvitations(actuelles => actuelles.filter(invitation => invitation.invitationCollectionId !== invitationId))
    }
    catch (erreur) { setMessageErreur(erreur instanceof ErreurCollectionsApi ? erreur.message : t('collectionInvitations.actionError')) }
    finally { setInvitationEnCours(null) }
  }

  return (
    <>
      <Menu.Item
        className="header-menu-item"
        leftSection={<Bell size={16} aria-hidden="true" />}
        rightSection={invitations.length > 0 ? <Badge color="red" size="sm">{invitations.length}</Badge> : null}
        onClick={() => { setOuvert(true); void chargerInvitations() }}
      >
        {t('header.invitations')}
      </Menu.Item>
      <Modal opened={ouvert} onClose={() => setOuvert(false)} title={t('collectionInvitations.title')} centered>
        <Stack gap="md">
          {messageErreur ? <Alert color="red" icon={<CircleAlert size={18} />}>{messageErreur}</Alert> : null}
          {chargement ? <Loader color="forest" size="sm" /> : null}
          {!chargement && invitations.length === 0 ? <Text>{t('collectionInvitations.empty')}</Text> : null}
          {invitations.map(invitation => (
            <Paper key={invitation.invitationCollectionId} withBorder p="md">
              <Stack gap="xs">
                <Text fw={600}>{invitation.nomCollection}</Text>
                <Text size="sm">{t('collectionInvitations.message', { login: invitation.loginInviteur, role: t(`roles.${invitation.role}`) })}</Text>
                <Group justify="flex-end">
                  <Button size="xs" variant="subtle" color="gray" loading={invitationEnCours === invitation.invitationCollectionId} onClick={() => void traiter(invitation.invitationCollectionId, false)}>{t('collectionInvitations.refuse')}</Button>
                  <Button size="xs" color="forest" loading={invitationEnCours === invitation.invitationCollectionId} onClick={() => void traiter(invitation.invitationCollectionId, true)}>{t('collectionInvitations.accept')}</Button>
                </Group>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Modal>
    </>
  )
}

export default PanneauInvitations
