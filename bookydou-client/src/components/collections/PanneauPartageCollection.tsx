import { Alert, Button, Group, Loader, Modal, Paper, Select, Stack, Table, Text, TextInput } from '@mantine/core'
import { CircleAlert, Search, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionMembreDto, InvitationCollectionGestionDto, InviterUtilisateurCollectionDto } from '../../dto/collections/CollectionDto'
import type { UtilisateurSuggestionDto } from '../../dto/utilisateurs/UtilisateurSuggestionDto'
import {
  annulerInvitationCollection,
  ErreurCollectionsApi,
  inviterUtilisateurCollection,
  listerInvitationsEnvoyeesCollection,
  listerMembresCollection,
  modifierMembreCollection,
  retirerMembreCollection,
} from '../../services/collections'
import { ErreurUtilisateursApi, rechercherSuggestionsUtilisateurs } from '../../services/utilisateurs'

type PanneauPartageCollectionProps = { collectionId: number, ouvert: boolean, onFermer: () => void }
type RoleCollection = InviterUtilisateurCollectionDto['role']

function PanneauPartageCollection({ collectionId, ouvert, onFermer }: PanneauPartageCollectionProps) {
  const { t } = useTranslation()
  const [membres, setMembres] = useState<CollectionMembreDto[]>([])
  const [invitations, setInvitations] = useState<InvitationCollectionGestionDto[]>([])
  const [login, setLogin] = useState('')
  const [suggestions, setSuggestions] = useState<UtilisateurSuggestionDto[]>([])
  const [selection, setSelection] = useState<UtilisateurSuggestionDto | null>(null)
  const [role, setRole] = useState<RoleCollection>('Enrichissement')
  const [chargement, setChargement] = useState(false)
  const [actionEnCours, setActionEnCours] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!ouvert) return
    setChargement(true)
    Promise.all([listerMembresCollection(collectionId), listerInvitationsEnvoyeesCollection(collectionId)])
      .then(([membresCharges, invitationsChargees]) => { setMembres(membresCharges); setInvitations(invitationsChargees) })
      .catch(erreur => setMessage(erreur instanceof ErreurCollectionsApi ? erreur.message : t('share.loadError')))
      .finally(() => setChargement(false))
  }, [collectionId, ouvert, t])

  useEffect(() => {
    if (!ouvert || selection?.login === login.trim() || login.trim().length < 2) { setSuggestions([]); return }
    const temporisation = window.setTimeout(() => {
      void rechercherSuggestionsUtilisateurs(login.trim(), collectionId)
        .then(setSuggestions)
        .catch(erreur => setMessage(erreur instanceof ErreurUtilisateursApi ? erreur.message : t('share.searchError')))
    }, 250)
    return () => window.clearTimeout(temporisation)
  }, [collectionId, login, ouvert, selection, t])

  async function inviter() {
    if (!selection || selection.estMembre || selection.invitationEnAttente) return
    setActionEnCours(true); setMessage(null)
    try {
      await inviterUtilisateurCollection(collectionId, { login: selection.login, role })
      setInvitations(await listerInvitationsEnvoyeesCollection(collectionId))
      setLogin(''); setSelection(null); setSuggestions([])
    } catch (erreur) { setMessage(erreur instanceof ErreurCollectionsApi ? erreur.message : t('share.inviteError')) }
    finally { setActionEnCours(false) }
  }

  async function modifierRole(utilisateurId: number, nouveauRole: RoleCollection) {
    try { setMembres(actuels => actuels.map(membre => membre.utilisateurId === utilisateurId ? { ...membre, role: nouveauRole } : membre)); await modifierMembreCollection(collectionId, utilisateurId, nouveauRole) }
    catch (erreur) { setMessage(erreur instanceof ErreurCollectionsApi ? erreur.message : t('share.memberError')) }
  }

  async function retirerMembre(utilisateurId: number) {
    try { await retirerMembreCollection(collectionId, utilisateurId); setMembres(actuels => actuels.filter(membre => membre.utilisateurId !== utilisateurId)) }
    catch (erreur) { setMessage(erreur instanceof ErreurCollectionsApi ? erreur.message : t('share.memberError')) }
  }

  async function annulerInvitation(invitationId: number) {
    try { await annulerInvitationCollection(collectionId, invitationId); setInvitations(actuelles => actuelles.filter(invitation => invitation.invitationCollectionId !== invitationId)) }
    catch (erreur) { setMessage(erreur instanceof ErreurCollectionsApi ? erreur.message : t('share.invitationError')) }
  }

  return <Modal opened={ouvert} onClose={onFermer} title={t('share.title')} size="lg" centered>
    <Stack gap="lg">
      {message ? <Alert color="red" icon={<CircleAlert size={18} />}>{message}</Alert> : null}
      {chargement ? <Loader color="forest" size="sm" /> : null}
      <Stack gap="xs">
        <Text fw={600}>{t('share.inviteSection')}</Text>
        <TextInput label={t('share.userLabel')} placeholder={t('share.userPlaceholder')} value={login} leftSection={<Search size={16} />} onChange={event => { setLogin(event.currentTarget.value); setSelection(null) }} />
        {suggestions.length > 0 ? <Paper withBorder p="xs"><Stack gap={2}>{suggestions.map(suggestion => <Button key={suggestion.utilisateurId} variant="subtle" color="forest" justify="flex-start" onClick={() => { setSelection(suggestion); setLogin(suggestion.login); setSuggestions([]) }}>{suggestion.login}</Button>)}</Stack></Paper> : null}
        <Group align="end"><Select label={t('share.roleLabel')} value={role} onChange={value => setRole((value as RoleCollection) ?? 'Enrichissement')} data={['Lecture', 'Enrichissement', 'Gestion']} /><Button color="forest" leftSection={<UserPlus size={17} />} loading={actionEnCours} disabled={!selection || selection.estMembre || selection.invitationEnAttente} onClick={() => void inviter()}>{t('share.invite')}</Button></Group>
      </Stack>
      <Stack gap="xs"><Text fw={600}>{t('share.members')}</Text><Table><Table.Tbody>{membres.map(membre => <Table.Tr key={membre.utilisateurId}><Table.Td>{membre.login}{membre.estProprietaire ? ` (${t('share.owner')})` : ''}</Table.Td><Table.Td><Select disabled={membre.estProprietaire} value={membre.role} onChange={value => void modifierRole(membre.utilisateurId, (value as RoleCollection) ?? 'Lecture')} data={['Lecture', 'Enrichissement', 'Gestion']} /></Table.Td><Table.Td>{!membre.estProprietaire ? <Button size="xs" variant="subtle" color="red" onClick={() => void retirerMembre(membre.utilisateurId)}>{t('share.remove')}</Button> : null}</Table.Td></Table.Tr>)}</Table.Tbody></Table></Stack>
      {invitations.length > 0 ? <Stack gap="xs"><Text fw={600}>{t('share.pendingInvitations')}</Text>{invitations.map(invitation => <Group key={invitation.invitationCollectionId} justify="space-between"><Text>{invitation.loginInvite} · {t(`roles.${invitation.role}`)}</Text><Button size="xs" variant="subtle" color="red" onClick={() => void annulerInvitation(invitation.invitationCollectionId)}>{t('share.cancelInvitation')}</Button></Group>)}</Stack> : null}
    </Stack>
  </Modal>
}

export default PanneauPartageCollection
