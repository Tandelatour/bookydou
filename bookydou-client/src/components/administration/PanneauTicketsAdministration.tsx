import { Alert, Anchor, Group, Paper, SegmentedControl, Select, Stack, Text, Title } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  STATUT_TICKET,
  type ListeTicketsAdministrationDto,
  type StatutTicket,
  type TicketAdministrationDto,
} from '../../dto/tickets/TicketDto'
import { modifierStatutTicket, recupererTicketsAdministration } from '../../services/tickets'
import IndicateurChargement from '../public/IndicateurChargement'
import EtiquettesTicket from '../tickets/EtiquettesTicket'
import '../../styles/tickets.css'

function PanneauTicketsAdministration({ formatterDate }: { formatterDate: Intl.DateTimeFormat }) {
  const { t } = useTranslation()
  const [clos, setClos] = useState(false)
  const [liste, setListe] = useState<ListeTicketsAdministrationDto | null>(null)
  const [ticketEnCours, setTicketEnCours] = useState<number | null>(null)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  useEffect(() => {
    let actif = true
    recupererTicketsAdministration(clos)
      .then((listeRecue) => { if (actif) setListe(listeRecue) })
      .catch((erreur: Error) => { if (actif) setMessageErreur(erreur.message) })
    return () => { actif = false }
  }, [clos])

  function changerOnglet(valeur: string) {
    setListe(null)
    setMessageErreur(null)
    setClos(valeur === 'clos')
  }

  async function changerStatut(ticket: TicketAdministrationDto, statut: StatutTicket) {
    setTicketEnCours(ticket.ticketId)
    setMessageErreur(null)
    try {
      await modifierStatutTicket(ticket.ticketId, statut)
      // Le ticket reste visible avec son nouveau statut jusqu'au prochain affichage de la liste,
      // pour pouvoir corriger une erreur de choix.
      setListe((presente) => presente && {
        ...presente,
        tickets: presente.tickets.map((element) => element.ticketId === ticket.ticketId ? { ...element, statut } : element),
      })
    }
    catch (erreur) {
      setMessageErreur(erreur instanceof Error ? erreur.message : t('tickets.statusError'))
    }
    finally {
      setTicketEnCours(null)
    }
  }

  return (
    <Paper className="espace-utilisateur-carte administration-liste" radius="xl" p="xl">
      <Stack gap="md">
        <Group justify="space-between" gap="sm">
          <Title order={2} className="espace-utilisateur-titre administration-titre-section">{t('tickets.adminTitle')}</Title>
          <SegmentedControl
            radius="xl"
            color="forest"
            aria-label={t('tickets.adminFilter')}
            value={clos ? 'clos' : 'ouverts'}
            onChange={changerOnglet}
            data={[
              { value: 'ouverts', label: t('tickets.adminOpen') },
              { value: 'clos', label: t('tickets.adminClosed') },
            ]}
          />
        </Group>

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}
        {!liste && !messageErreur ? <IndicateurChargement /> : null}
        {liste?.tickets.length === 0 ? <Text className="espace-utilisateur-meta">{t('tickets.adminEmpty')}</Text> : null}
        {liste?.tickets.map((ticket) => (
          <article key={ticket.ticketId} className="tickets-ligne-administration">
            <Stack gap="xs">
              <Group justify="space-between" gap="xs">
                <EtiquettesTicket type={ticket.type} />
                <Select
                  size="sm"
                  radius="xl"
                  w={150}
                  allowDeselect={false}
                  aria-label={t('tickets.adminStatus', { titre: ticket.titre })}
                  disabled={ticketEnCours === ticket.ticketId}
                  value={String(ticket.statut)}
                  onChange={(valeur) => { if (valeur) void changerStatut(ticket, Number(valeur) as StatutTicket) }}
                  data={Object.values(STATUT_TICKET).map((statut) => ({ value: String(statut), label: t(`tickets.statuses.${statut}`) }))}
                />
              </Group>
              <Title order={3} className="tickets-titre">{ticket.titre}</Title>
              <Text className="espace-utilisateur-texte tickets-description">{ticket.description}</Text>
              <Text size="sm" className="espace-utilisateur-meta tickets-description">
                {ticket.auteurLogin} · <Anchor size="sm" href={`mailto:${ticket.auteurEmail}`}>{ticket.auteurEmail}</Anchor>
                {' · '}{formatterDate.format(new Date(ticket.dateCreation))}
                {ticket.page ? ` · ${t('tickets.adminPage', { page: ticket.page })}` : null}
              </Text>
            </Stack>
          </article>
        ))}
        {liste && liste.nombreTotal > liste.tickets.length ? (
          <Text className="espace-utilisateur-meta">
            {t('tickets.adminTruncated', { affiches: liste.tickets.length, total: liste.nombreTotal })}
          </Text>
        ) : null}
      </Stack>
    </Paper>
  )
}

export default PanneauTicketsAdministration
