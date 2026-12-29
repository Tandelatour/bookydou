import { ActionIcon, Button, Portal, Text, UnstyledButton } from '@mantine/core'
import { BookCheck, BookOpen, FolderPlus, Pencil, Trash2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { BarreSelectionLivresCollectionProps } from './BarreSelectionLivresCollection'

type BarreSelectionMobileProps = BarreSelectionLivresCollectionProps & {
  onAnnuler: () => void
  onToutSelectionner: () => void
}

// Sur téléphone, les actions prennent la place de la barre basse : elles restent sous le pouce,
// où que l'on soit dans la liste.
function BarreSelectionMobile({
  nombreSelectionnes,
  peutModifier,
  peutModifierFiche,
  actionEnCours,
  onModifier,
  onMarquerLecture,
  onAjouterACollection,
  onRetirer,
  onAnnuler,
  onToutSelectionner,
}: BarreSelectionMobileProps) {
  const { t } = useTranslation()
  const actions = [
    { cle: 'lu', libelle: t('collectionDetail.read'), description: t('collectionDetail.markRead'), icone: BookCheck, action: () => onMarquerLecture(true), visible: true },
    { cle: 'non-lu', libelle: t('collectionDetail.unread'), description: t('collectionDetail.markUnread'), icone: BookOpen, action: () => onMarquerLecture(false), visible: true },
    { cle: 'collection', libelle: t('collectionDetail.targetCollection'), description: t('collectionDetail.addToCollection'), icone: FolderPlus, action: onAjouterACollection, visible: peutModifier },
    { cle: 'modifier', libelle: t('collectionDetail.editBook'), description: t('collectionDetail.editBook'), icone: Pencil, action: onModifier, visible: peutModifier && peutModifierFiche && nombreSelectionnes === 1 },
    { cle: 'retirer', libelle: t('collectionDetail.removeShort'), description: t('collectionDetail.removeFromCollection'), icone: Trash2, action: onRetirer, visible: peutModifier },
  ].filter((action) => action.visible)

  return (
    <Portal>
      <div className="barre-selection-mobile" role="toolbar" aria-label={t('collectionDetail.actions')}>
        <div className="barre-selection-mobile-entete">
          <Text className="collection-tableau-selection-texte" aria-live="polite">
            {nombreSelectionnes === 0 ? t('collectionDetail.selectPrompt') : t(nombreSelectionnes > 1 ? 'collectionDetail.selectedBooksCountMany' : 'collectionDetail.selectedBooksCountOne', { count: nombreSelectionnes })}
          </Text>
          <Button variant="subtle" color="forest" size="compact-md" className="barre-selection-mobile-tout" onClick={onToutSelectionner}>
            {t('collectionDetail.selectAll')}
          </Button>
          <ActionIcon variant="subtle" color="forest" radius="xl" size={44} aria-label={t('collectionDetail.cancelSelection')} onClick={onAnnuler}>
            <X size={20} aria-hidden="true" />
          </ActionIcon>
        </div>
        <div className="barre-selection-mobile-actions">
          {actions.map(({ cle, libelle, description, icone: Icone, action }) => (
            <UnstyledButton
              key={cle}
              className={`barre-selection-mobile-action${cle === 'retirer' ? ' barre-selection-mobile-action-retrait' : ''}`}
              aria-label={description}
              disabled={actionEnCours !== null || nombreSelectionnes === 0}
              onClick={action}
            >
              <Icone size={20} aria-hidden="true" />
              <span>{libelle}</span>
            </UnstyledButton>
          ))}
        </div>
      </div>
    </Portal>
  )
}

export default BarreSelectionMobile
