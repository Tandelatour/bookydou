import { Alert, Button, Paper, SegmentedControl, Stack, Text, Textarea, TextInput } from '@mantine/core'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { TYPE_TICKET, type TicketDto, type TypeTicket } from '../../dto/tickets/TicketDto'
import { creerTicket } from '../../services/tickets'

type FormulaireTicketProps = {
  pageOrigine: string | null
  onTicketCree: (ticket: TicketDto) => void
}

function FormulaireTicket({ pageOrigine, onTicketCree }: FormulaireTicketProps) {
  const { t } = useTranslation()
  const [type, setType] = useState<TypeTicket>(TYPE_TICKET.probleme)
  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  const [envoye, setEnvoye] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const estIncomplet = !titre.trim() || !description.trim()
  const page = type === TYPE_TICKET.probleme ? pageOrigine : null

  async function envoyer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    if (estIncomplet || envoiEnCours) return
    setEnvoiEnCours(true)
    setEnvoye(false)
    setMessageErreur(null)

    try {
      onTicketCree(await creerTicket({ type, titre: titre.trim(), description: description.trim(), page }))
      setTitre('')
      setDescription('')
      setEnvoye(true)
    }
    catch (erreur) {
      setMessageErreur(erreur instanceof Error ? erreur.message : t('tickets.sendError'))
    }
    finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <Paper className="espace-utilisateur-carte espace-utilisateur-carte-form" radius="xl" p="xl">
      <form onSubmit={(evenement) => void envoyer(evenement)}>
        <Stack gap="md">
          <SegmentedControl
            fullWidth
            radius="xl"
            color="forest"
            aria-label={t('tickets.typeLabel')}
            value={String(type)}
            onChange={(valeur) => setType(Number(valeur) as TypeTicket)}
            data={Object.values(TYPE_TICKET).map((valeur) => ({ value: String(valeur), label: t(`tickets.types.${valeur}`) }))}
          />
          <TextInput
            label={t('tickets.titleLabel')}
            value={titre}
            onChange={(evenement) => setTitre(evenement.currentTarget.value)}
            maxLength={150}
            radius="xl"
            required
          />
          <Textarea
            label={t('tickets.descriptionLabel')}
            description={type === TYPE_TICKET.probleme ? t('tickets.problemHelp') : undefined}
            value={description}
            onChange={(evenement) => setDescription(evenement.currentTarget.value)}
            maxLength={4000}
            autosize
            minRows={5}
            maxRows={14}
            radius="lg"
            required
          />
          {page ? <Text size="sm" className="espace-utilisateur-meta">{t('tickets.pageAttached')}</Text> : null}
          {messageErreur ? (
            <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
              {messageErreur}
            </Alert>
          ) : null}
          {envoye ? (
            <Alert color="green" role="status" icon={<CircleCheck size={18} aria-hidden="true" />} radius="xl" variant="light">
              {t('tickets.sent')}
            </Alert>
          ) : null}
          <Button type="submit" radius="xl" color="forest" loading={envoiEnCours} disabled={estIncomplet}>
            {t('tickets.send')}
          </Button>
        </Stack>
      </form>
    </Paper>
  )
}

export default FormulaireTicket
