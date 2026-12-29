import { Button, Menu } from '@mantine/core'
import { MoreHorizontal, Pencil, Share2, Trash2, UserPlus, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionDetailDto, CollectionDto } from '../../dto/collections/CollectionDto'

type MenuCollectionProps = {
  collection: Pick<CollectionDto | CollectionDetailDto, 'collectionId' | 'nom' | 'role'>
  collections: CollectionDto[]
  // Inutile sur téléphone : le nom de la collection, dans l'en-tête, ouvre déjà cette liste.
  afficherChangementCollection: boolean
  onPartager: () => void
  onSupprimer: () => void
  onQuitter: () => void
}

function MenuCollection({ collection, collections, afficherChangementCollection, onPartager, onSupprimer, onQuitter }: MenuCollectionProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <Menu shadow="lg" width={260} position="bottom-end" withinPortal>
      <Menu.Target>
        <Button className="menu-collection-bouton" variant="subtle" color="forest" radius="xl" aria-label={t('collectionMenu.open')}>
          <MoreHorizontal size={20} aria-hidden="true" />
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t('collectionMenu.title')}</Menu.Label>
        {afficherChangementCollection ? (
          <>
            <Menu.Label>{t('collectionMenu.changeCollection')}</Menu.Label>
            {collections.filter(element => element.collectionId !== collection.collectionId).map(element => (
              <Menu.Item key={element.collectionId} onClick={() => navigate(`/collections/${element.collectionId}`)}>
                {element.nom}
              </Menu.Item>
            ))}
            {collections.length === 1 ? <Menu.Item disabled>{t('collectionMenu.noOtherCollection')}</Menu.Item> : null}
            <Menu.Divider />
          </>
        ) : null}
        {collection.role === 'Gestion' ? (
          <>
            <Menu.Item leftSection={<Share2 size={16} />} onClick={onPartager}>{t('collectionMenu.share')}</Menu.Item>
            <Menu.Item leftSection={<Users size={16} />} onClick={onPartager}>{t('collectionMenu.members')}</Menu.Item>
            <Menu.Item leftSection={<Pencil size={16} />} onClick={() => navigate(`/collections/${collection.collectionId}/modifier`)}>
              {t('collectionMenu.edit')}
            </Menu.Item>
            <Menu.Item leftSection={<Trash2 size={16} />} color="red" onClick={onSupprimer}>{t('collectionMenu.delete')}</Menu.Item>
          </>
        ) : (
          <Menu.Item leftSection={<UserPlus size={16} />} color="red" onClick={onQuitter}>{t('collectionMenu.leave')}</Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  )
}

export default MenuCollection
