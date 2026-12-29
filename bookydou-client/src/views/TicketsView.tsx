import { Alert, Group, Paper, Stack, Text, Title } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import IndicateurChargement from '../components/public/IndicateurChargement'
import EtiquettesTicket from '../components/tickets/EtiquettesTicket'
import FormulaireTicket from '../components/tickets/FormulaireTicket'
import type { TicketDto } from '../dto/tickets/TicketDto'
import { recupererMesTickets } from '../services/tickets'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import '../styles/tickets.css'
import MainView from './MainView'

function TicketsView() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const pageOrigine = (location.state as { pageOrigine?: string } | null)?.pageOrigine ?? null
  const [tickets, setTickets] = useState<TicketDto[]>([])
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const formatterDate = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' })

  useEffect(() => {
    let actif = true
    recupererMesTickets()
      .then((ticketsRecus) => {
        // Un message envoyé pendant le chargement est déjà affiché : il n'est pas ajouté deux fois.
        if (actif) setTickets((presents) => fusionnerTickets(presents, ticketsRecus))
      })
      .catch((erreur: Error) => {
        if (actif) setMessageErreur(erreur.message)
      })
      .finally(() => {
        if (actif) setChargement(false)
      })
    return () => { actif = false }
  }, [])

  return (
    <MainView
      tailleContenu="md"
      classeContenu="page-publique-main"
      contenuEnteteMobile={<Text className="header-titre-mobile">{t('tickets.menu')}</Text>}
    >
      <Stack gap="lg" className="tickets-page">
        <Title order={1} className="espace-utilisateur-titre">{t('tickets.title')}</Title>
        <FormulaireTicket
          pageOrigine={pageOrigine}
          onTicketCree={(ticket) => setTickets((presents) => fusionnerTickets([ticket], presents))}
        />

        <Title order={2} className="espace-utilisateur-titre administration-titre-section">{t('tickets.mine')}</Title>
        {chargement ? <IndicateurChargement /> : null}
        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}
        {!chargement && !messageErreur && tickets.length === 0
          ? <Text className="espace-utilisateur-meta">{t('tickets.mineEmpty')}</Text>
          : null}
        {tickets.map((ticket) => (
          <Paper key={ticket.ticketId} component="article" className="espace-utilisateur-carte" radius="xl" p="lg">
            <Stack gap="xs">
              <Group justify="space-between" gap="xs">
                <EtiquettesTicket type={ticket.type} statut={ticket.statut} />
                <Text size="sm" className="espace-utilisateur-meta">{formatterDate.format(new Date(ticket.dateCreation))}</Text>
              </Group>
              <Title order={3} className="tickets-titre">{ticket.titre}</Title>
              <Text className="espace-utilisateur-texte tickets-description">{ticket.description}</Text>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </MainView>
  )
}

function fusionnerTickets(prioritaires: TicketDto[], autres: TicketDto[]): TicketDto[] {
  const identifiants = new Set(prioritaires.map((ticket) => ticket.ticketId))
  return [...prioritaires, ...autres.filter((ticket) => !identifiants.has(ticket.ticketId))]
}

export default TicketsView
