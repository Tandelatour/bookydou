import { Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

type ModalSuppressionCollectionProps = {
  ouverte: boolean
  nomCollection: string
  nombreLivres: number
  estCollectionParDefaut: boolean
  suppressionEnCours: boolean
  onFermer: () => void
  onConfirmer: () => void
}

function ModalSuppressionCollection({
  ouverte,
  nomCollection,
  nombreLivres,
  estCollectionParDefaut,
  suppressionEnCours,
  onFermer,
  onConfirmer,
}: ModalSuppressionCollectionProps) {
  const { t } = useTranslation()
  const [secondesRestantes, setSecondesRestantes] = useState(5)

  useEffect(() => {
    if (!ouverte) {
      return
    }

    setSecondesRestantes(5)
    const temporisation = window.setInterval(() => {
      setSecondesRestantes((secondes) => Math.max(0, secondes - 1))
    }, 1000)

    return () => {
      window.clearInterval(temporisation)
    }
  }, [ouverte])

  const confirmationAccessible = secondesRestantes === 0
    && !suppressionEnCours
    && !estCollectionParDefaut

  return (
    <Modal
      opened={ouverte}
      onClose={suppressionEnCours ? () => undefined : onFermer}
      title={t('collections.deleteModal.title')}
      centered
      radius="xl"
      classNames={{
        content: 'collection-suppression-modal-contenu',
        body: 'collection-suppression-modal-corps',
        overlay: 'collection-suppression-modal-overlay',
      }}
    >
      <Stack gap="lg">
        <Text className="espace-utilisateur-texte">
          {t('collections.deleteModal.message')}
        </Text>
        <Text component="p" className="collection-suppression-modal-nom">
          {t('collections.deleteModal.collectionName', {
            nom: nomCollection,
          })}
        </Text>
        <Text className="espace-utilisateur-meta collection-suppression-modal-avertissement">
          {estCollectionParDefaut
            ? t('collections.deleteModal.defaultWarning')
            : t('collections.deleteModal.warning', { count: nombreLivres })}
        </Text>
        <Group justify="flex-end" gap="sm" mt="xs">
          <Button
            radius="xl"
            variant="subtle"
            color="gray"
            onClick={onFermer}
            disabled={suppressionEnCours}
          >
            {t('collections.deleteModal.cancel')}
          </Button>
          <Button
            radius="xl"
            color="red"
            onClick={onConfirmer}
            loading={suppressionEnCours}
            disabled={!confirmationAccessible}
          >
            {secondesRestantes > 0
              ? t('collections.deleteModal.confirmIn', { count: secondesRestantes })
              : t('collections.deleteModal.confirm')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalSuppressionCollection
