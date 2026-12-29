import { Paper, Text } from '@mantine/core'
import { BookOpen } from 'lucide-react'
import { type CSSProperties, useState } from 'react'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import { useSourceImage } from '../../hooks/useSourceImage'
import { obtenirCouleurCouvertureRemplacement } from '../../utils/couleurCouverture'

type CarteLivreCollectionProps = {
  livre: CollectionLivreDto
  tailleCarte: 'petite' | 'moyenne'
  onOuvrir: (livreId: number) => void
}

function CarteLivreCollection({ livre, tailleCarte, onOuvrir }: CarteLivreCollectionProps) {
  const source = useSourceImage(livre.imageUrl)
  const [imageIndisponible, setImageIndisponible] = useState(false)
  const afficherImage = source !== null && !imageIndisponible

  return (
    <Paper
      className={`espace-utilisateur-carte collection-detail-carte-livre collection-detail-carte-livre-${tailleCarte}${afficherImage ? '' : ' collection-detail-carte-livre-sans-couverture'}`}
      radius="xl"
      role="link"
      tabIndex={0}
      aria-label={livre.titre}
      onClick={() => onOuvrir(livre.livreId)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOuvrir(livre.livreId)
        }
      }}
    >
      {afficherImage ? (
        <img
          className="collection-detail-carte-image"
          src={source}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImageIndisponible(true)}
        />
      ) : (
        <div
          className="collection-detail-carte-sans-couverture"
          style={{ '--couleur-couverture': obtenirCouleurCouvertureRemplacement(livre.livreId) } as CSSProperties}
          aria-hidden="true"
        >
          <BookOpen className="collection-detail-carte-sans-couverture-icone" strokeWidth={1.4} />
        </div>
      )}
      <div className="collection-detail-carte-contenu">
        <Text component="h3" className="collection-detail-carte-titre">
          {livre.titre}
        </Text>
        <Text className="collection-detail-carte-auteur">{livre.auteurTexte}</Text>
      </div>
    </Paper>
  )
}

export default CarteLivreCollection
