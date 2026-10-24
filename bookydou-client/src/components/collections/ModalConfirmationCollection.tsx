import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'

type ModalConfirmationCollectionProps = {
  ouverte: boolean
  titre: string
  message: string
  libelleConfirmation: string
  actionEnCours?: boolean
  onFermer: () => void
  onConfirmer: () => void
}

// Remplace la boîte de dialogue native, peu lisible dans l'application installée.
function ModalConfirmationCollection({
  ouverte,
  titre,
  message,
  libelleConfirmation,
  actionEnCours = false,
  onFermer,
  onConfirmer,
}: ModalConfirmationCollectionProps) {
  const { t } = useTranslation()

  return (
    <Modal
      opened={ouverte}
      onClose={actionEnCours ? () => undefined : onFermer}
      title={titre}
      centered
      radius="xl"
      classNames={{
        content: 'collection-suppression-modal-contenu',
        body: 'collection-suppression-modal-corps',
        overlay: 'collection-suppression-modal-overlay',
      }}
    >
      <Stack gap="lg">
        <Text className="espace-utilisateur-texte">{message}</Text>
        <Group justify="flex-end" gap="sm">
          <Button radius="xl" variant="subtle" color="gray" onClick={onFermer} disabled={actionEnCours}>
            {t('collectionMenu.confirmCancel')}
          </Button>
          <Button radius="xl" color="red" onClick={onConfirmer} loading={actionEnCours}>
            {libelleConfirmation}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalConfirmationCollection
