import { Button, Modal, Select, Stack } from '@mantine/core'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionDto } from '../../dto/collections/CollectionDto'

type ModalAjoutLivresCollectionProps = {
  ouverte: boolean
  collectionIdCourante: number
  collections: CollectionDto[]
  ajoutEnCours: boolean
  onFermer: () => void
  onConfirmer: (collectionIdCible: number) => Promise<void>
}

function ModalAjoutLivresCollection({
  ouverte,
  collectionIdCourante,
  collections,
  ajoutEnCours,
  onFermer,
  onConfirmer,
}: ModalAjoutLivresCollectionProps) {
  const { t } = useTranslation()
  const [collectionDestinationId, setCollectionDestinationId] = useState<string | null>(null)
  const collectionOptions = collections
    .filter((collection) => collection.collectionId !== collectionIdCourante)
    .map((collection) => ({ value: String(collection.collectionId), label: collection.nom }))

  async function confirmer() {
    if (!collectionDestinationId) {
      return
    }

    await onConfirmer(Number(collectionDestinationId))
    setCollectionDestinationId(null)
  }

  return (
    <Modal opened={ouverte} onClose={onFermer} title={t('collectionDetail.addToCollection')} centered>
      <Stack gap="md">
        <Select
          label={t('collectionDetail.targetCollection')}
          data={collectionOptions}
          value={collectionDestinationId}
          onChange={setCollectionDestinationId}
          searchable
        />
        <Button
          color="forest"
          disabled={!collectionDestinationId}
          loading={ajoutEnCours}
          onClick={() => void confirmer()}
        >
          {t('collectionDetail.addToCollection')}
        </Button>
      </Stack>
    </Modal>
  )
}

export default ModalAjoutLivresCollection
