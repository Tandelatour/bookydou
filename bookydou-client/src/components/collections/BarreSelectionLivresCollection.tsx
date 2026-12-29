import { Button, Group, Text } from '@mantine/core'
import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export type BarreSelectionLivresCollectionProps = {
  nombreSelectionnes: number
  peutModifier: boolean
  peutModifierFiche: boolean
  actionEnCours: string | null
  onModifier: () => void
  onMarquerLecture: (lu: boolean) => void
  onAjouterACollection: () => void
  onRetirer: () => void
}

function BarreSelectionLivresCollection({
  nombreSelectionnes,
  peutModifier,
  peutModifierFiche,
  actionEnCours,
  onModifier,
  onMarquerLecture,
  onAjouterACollection,
  onRetirer,
}: BarreSelectionLivresCollectionProps) {
  const { t } = useTranslation()

  return (
    <Group justify="space-between" gap="sm" className="collection-tableau-selection">
      <Text className="collection-tableau-selection-texte">
        {t(nombreSelectionnes > 1 ? 'collectionDetail.selectedBooksCountMany' : 'collectionDetail.selectedBooksCountOne', { count: nombreSelectionnes })}
      </Text>
      <Group gap="xs">
        {peutModifier && peutModifierFiche ? <Button size="xs" variant="light" color="forest" leftSection={<Pencil size={14} aria-hidden="true" />} onClick={onModifier}>{t('collectionDetail.editBook')}</Button> : null}
        <Button size="xs" variant="light" color="forest" loading={actionEnCours === 'lecture'} onClick={() => onMarquerLecture(true)}>{t('collectionDetail.markRead')}</Button>
        <Button size="xs" variant="light" color="forest" loading={actionEnCours === 'lecture'} onClick={() => onMarquerLecture(false)}>{t('collectionDetail.markUnread')}</Button>
        {peutModifier ? <>
          <Button size="xs" variant="light" color="forest" onClick={onAjouterACollection}>{t('collectionDetail.addToCollection')}</Button>
          <Button size="xs" variant="light" color="red" loading={actionEnCours === 'retrait'} onClick={onRetirer}>{t('collectionDetail.removeFromCollection')}</Button>
        </> : null}
      </Group>
    </Group>
  )
}

export default BarreSelectionLivresCollection
