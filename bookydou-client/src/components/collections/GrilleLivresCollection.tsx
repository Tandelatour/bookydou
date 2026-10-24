import { Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { TailleTypographieTableau } from '../../modeles/tableauLivresCollection'
import CarteLivreCollection from './CarteLivreCollection'

type GrilleLivresCollectionProps = {
  collectionId: number
  livres: CollectionLivreDto[]
  tailleCartes: 'petite' | 'moyenne'
  tailleTexte: TailleTypographieTableau
}

function GrilleLivresCollection({
  collectionId,
  livres,
  tailleCartes,
  tailleTexte,
}: GrilleLivresCollectionProps) {
  const { t } = useTranslation()
  const naviguer = useNavigate()

  function ouvrirLivre(livreId: number) {
    naviguer(`/livres/${livreId}?collectionId=${collectionId}`)
  }

  if (livres.length === 0) {
    return <Text className="collection-detail-grille-vide">{t('collectionDetail.noTableResults')}</Text>
  }

  return (
    <div className={`collection-detail-grille collection-detail-grille-${tailleCartes} collection-detail-grille-texte-${tailleTexte}`}>
      {livres.map((livre) => (
        <CarteLivreCollection
          key={livre.livreId}
          livre={livre}
          tailleCarte={tailleCartes}
          onOuvrir={ouvrirLivre}
        />
      ))}
    </div>
  )
}

export default GrilleLivresCollection
