import { Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import { useAppuiLong } from '../../hooks/useAppuiLong'
import type { TailleTypographieTableau } from '../../modeles/tableauLivresCollection'
import LigneLivreMobile from './LigneLivreMobile'

type ListeLivresMobileProps = {
  livres: CollectionLivreDto[]
  idsSelectionnes: ReadonlySet<number>
  modeSelection: boolean
  tailleTypographie: TailleTypographieTableau
  onOuvrirLivre: (livre: CollectionLivreDto) => void
  onSelectionChange: (ids: Set<number>) => void
}

// Un appui ouvre le livre ; un appui long commence une sélection, où chaque appui coche ou décoche.
function ListeLivresMobile({ livres, idsSelectionnes, modeSelection, tailleTypographie, onOuvrirLivre, onSelectionChange }: ListeLivresMobileProps) {
  const { t } = useTranslation()
  const obtenirGestes = useAppuiLong<CollectionLivreDto>(basculerLivre)

  function basculerLivre(livre: CollectionLivreDto) {
    const ids = new Set(idsSelectionnes)
    if (!ids.delete(livre.livreId)) ids.add(livre.livreId)
    onSelectionChange(ids)
  }

  if (livres.length === 0) {
    return <Text className="collection-detail-grille-vide">{t('collectionDetail.noTableResults')}</Text>
  }

  return (
    <ul className={`liste-livres-mobile liste-livres-mobile-texte-${tailleTypographie}`} aria-label={t('collectionDetail.tableLabel')}>
      {livres.map((livre) => (
        <LigneLivreMobile
          key={livre.livreId}
          livre={livre}
          modeSelection={modeSelection}
          selectionne={idsSelectionnes.has(livre.livreId)}
          gestes={obtenirGestes(livre, () => (modeSelection ? basculerLivre(livre) : onOuvrirLivre(livre)))}
        />
      ))}
    </ul>
  )
}

export default ListeLivresMobile
