export const TYPE_TICKET = { probleme: 1, idee: 2 } as const
export type TypeTicket = typeof TYPE_TICKET[keyof typeof TYPE_TICKET]

export const STATUT_TICKET = { nouveau: 1, enCours: 2, termine: 3, refuse: 4 } as const
export type StatutTicket = typeof STATUT_TICKET[keyof typeof STATUT_TICKET]

export type CreerTicketDto = {
  type: TypeTicket
  titre: string
  description: string
  page: string | null
}

export type TicketDto = {
  ticketId: number
  type: TypeTicket
  statut: StatutTicket
  titre: string
  description: string
  dateCreation: string
}

export type TicketAdministrationDto = TicketDto & {
  page: string | null
  auteurLogin: string
  auteurEmail: string
}

export type ListeTicketsAdministrationDto = {
  nombreTotal: number
  tickets: TicketAdministrationDto[]
}
