import { Badge, Group } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { STATUT_TICKET, TYPE_TICKET, type StatutTicket, type TypeTicket } from '../../dto/tickets/TicketDto'

const couleursStatut: Record<StatutTicket, string> = {
  [STATUT_TICKET.nouveau]: 'blue',
  [STATUT_TICKET.enCours]: 'orange',
  [STATUT_TICKET.termine]: 'green',
  [STATUT_TICKET.refuse]: 'gray',
}

function EtiquettesTicket({ type, statut }: { type: TypeTicket, statut?: StatutTicket }) {
  const { t } = useTranslation()

  return (
    <Group gap="xs">
      <Badge variant="outline" color={type === TYPE_TICKET.probleme ? 'red' : 'forest'}>
        {t(`tickets.types.${type}`)}
      </Badge>
      {statut ? <Badge variant="light" color={couleursStatut[statut]}>{t(`tickets.statuses.${statut}`)}</Badge> : null}
    </Group>
  )
}

export default EtiquettesTicket
