import { Menu, UnstyledButton } from '@mantine/core'
import { Check, ChevronDown, Library, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionDetailDto, CollectionDto } from '../../dto/collections/CollectionDto'

type SelecteurCollectionEnteteProps = {
  collection: Pick<CollectionDetailDto, 'collectionId' | 'nom' | 'livres'>
  collections: CollectionDto[]
}

// Sur téléphone, le nom de la collection ouverte occupe l'en-tête : le toucher
// permet de passer directement à une autre collection.
function SelecteurCollectionEntete({ collection, collections }: SelecteurCollectionEnteteProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const nombreLivres = collection.livres.length

  return (
    <Menu shadow="lg" width={280} position="bottom-start" offset={10} withinPortal>
      <Menu.Target>
        <UnstyledButton className="selecteur-collection-entete" aria-label={t('collectionMenu.changeCollection')}>
          <span className="selecteur-collection-entete-textes">
            <span className="selecteur-collection-entete-nom">{collection.nom}</span>
            <span className="selecteur-collection-entete-compteur">
              {t(nombreLivres > 1 ? 'collectionDetail.bookCountMany' : 'collectionDetail.bookCountOne', { count: nombreLivres })}
            </span>
          </span>
          <ChevronDown size={18} aria-hidden="true" className="selecteur-collection-entete-chevron" />
        </UnstyledButton>
      </Menu.Target>

      <Menu.Dropdown className="selecteur-collection-entete-menu">
        <Menu.Label>{t('collectionMenu.changeCollection')}</Menu.Label>
        {collections.map(element => {
          const estCollectionOuverte = element.collectionId === collection.collectionId
          return (
            <Menu.Item
              key={element.collectionId}
              rightSection={estCollectionOuverte ? <Check size={16} aria-hidden="true" /> : null}
              aria-current={estCollectionOuverte ? 'page' : undefined}
              onClick={() => {
                if (!estCollectionOuverte) void navigate(`/collections/${element.collectionId}`)
              }}
            >
              {element.nom}
            </Menu.Item>
          )
        })}
        <Menu.Divider />
        <Menu.Item leftSection={<Library size={16} aria-hidden="true" />} onClick={() => void navigate('/collections/gestion')}>
          {t('collectionMenu.manageCollections')}
        </Menu.Item>
        <Menu.Item leftSection={<Plus size={16} aria-hidden="true" />} onClick={() => void navigate('/collections/nouvelle')}>
          {t('collectionMenu.createCollection')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}

export default SelecteurCollectionEntete
