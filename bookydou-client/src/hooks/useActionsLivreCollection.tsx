import { Menu } from '@mantine/core'
import { BookOpen, Check, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CollectionLivreDto } from '../dto/collections/CollectionDto'
import type { ActionLivre } from '../modeles/tableauLivresCollection'

type ParametresActionsLivre = {
  peutModifier: boolean
  onOuvrir: (livre: CollectionLivreDto) => void
  onModifier: (livre: CollectionLivreDto) => void
  onLectureChange: (livre: CollectionLivreDto, lu: boolean) => void
  onRetirer: (livre: CollectionLivreDto) => void
}

// Actions proposées pour un livre, partagées par le menu de ligne et le menu contextuel.
export function useActionsLivreCollection({ peutModifier, onOuvrir, onModifier, onLectureChange, onRetirer }: ParametresActionsLivre) {
  const { t } = useTranslation()

  function construireActionsLivre(livre: CollectionLivreDto): ActionLivre[] {
    const actionOuvrir: ActionLivre = {
      cle: 'ouvrir',
      icone: <BookOpen size={14} aria-hidden="true" />,
      libelle: t('collectionDetail.openBook'),
      onClick: () => onOuvrir(livre),
    }

    // Le statut de lecture est personnel : il reste modifiable par un membre en lecture seule.
    const actionLecture: ActionLivre = {
      cle: 'lecture',
      icone: <Check size={14} aria-hidden="true" />,
      libelle: livre.lu ? t('collectionDetail.markUnread') : t('collectionDetail.markRead'),
      onClick: () => onLectureChange(livre, !livre.lu),
    }

    if (!peutModifier) {
      return [actionOuvrir, actionLecture]
    }

    const actionModifier: ActionLivre = {
      cle: 'modifier',
      icone: <Pencil size={14} aria-hidden="true" />,
      libelle: t('collectionDetail.editBook'),
      onClick: () => onModifier(livre),
    }

    return [actionOuvrir, ...(livre.peutModifier !== false ? [actionModifier] : []), actionLecture, {
      cle: 'retirer',
      color: 'red',
      icone: <Trash2 size={14} aria-hidden="true" />,
      libelle: t('collectionDetail.removeFromCollection'),
      onClick: () => onRetirer(livre),
    }]
  }

  function rendreActionsLivre(livre: CollectionLivreDto, onActionTerminee?: () => void) {
    return construireActionsLivre(livre).map((action) => (
      <Menu.Item
        key={`${livre.livreId}-${action.cle}`}
        color={action.color}
        leftSection={action.icone}
        onClick={() => {
          action.onClick()
          onActionTerminee?.()
        }}
      >
        {action.libelle}
      </Menu.Item>
    ))
  }

  return rendreActionsLivre
}
