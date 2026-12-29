import type {
  CreerTicketDto,
  ListeTicketsAdministrationDto,
  StatutTicket,
  TicketDto,
} from '../dto/tickets/TicketDto'
import { envoyerRequeteApi, estCorpsErreurApi, extraireMessageErreurApi, lireCorpsJson } from './api'
import i18n from './i18n'

async function lireReponse<T>(response: Response, cleMessageParDefaut: string): Promise<T> {
  const corps = await lireCorpsJson<T>(response)
  if (response.ok && corps !== null) return corps

  throw new Error(extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, i18n.t(cleMessageParDefaut)))
}

async function envoyer(chemin: string, cleMessageParDefaut: string, init?: RequestInit): Promise<Response> {
  try {
    return await envoyerRequeteApi(chemin, init)
  }
  catch {
    throw new Error(i18n.t(cleMessageParDefaut))
  }
}

export async function creerTicket(donnees: CreerTicketDto): Promise<TicketDto> {
  const response = await envoyer('/tickets', 'tickets.sendError', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(donnees),
  })
  return lireReponse<TicketDto>(response, 'tickets.sendError')
}

export async function recupererMesTickets(): Promise<TicketDto[]> {
  return lireReponse<TicketDto[]>(await envoyer('/tickets', 'tickets.loadError'), 'tickets.loadError')
}

export async function recupererTicketsAdministration(clos: boolean): Promise<ListeTicketsAdministrationDto> {
  const response = await envoyer(`/administration/tickets?clos=${clos}`, 'tickets.loadError')
  return lireReponse<ListeTicketsAdministrationDto>(response, 'tickets.loadError')
}

export async function modifierStatutTicket(ticketId: number, statut: StatutTicket): Promise<void> {
  const response = await envoyer(`/administration/tickets/${ticketId}/statut`, 'tickets.statusError', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ statut }),
  })
  if (!response.ok) throw new Error(i18n.t('tickets.statusError'))
}
