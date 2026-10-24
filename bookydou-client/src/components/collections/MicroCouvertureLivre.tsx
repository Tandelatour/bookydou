import type { CSSProperties } from 'react'
import { obtenirCouleurCouvertureRemplacement } from '../../utils/couleurCouverture'

type MicroCouvertureLivreProps = {
  livreId: number
  imageUrl: string | null
  titre: string
}

function MicroCouvertureLivre({ livreId, imageUrl, titre }: MicroCouvertureLivreProps) {
  if (!imageUrl) {
    return (
      <span
        className="collection-tableau-miniature-vide"
        style={{ '--couleur-couverture': obtenirCouleurCouvertureRemplacement(livreId) } as CSSProperties}
        title={titre}
        aria-hidden="true"
      />
    )
  }

  return (
    <img
      className="collection-tableau-miniature"
      src={imageUrl}
      alt=""
      title={titre}
      loading="lazy"
    />
  )
}

export default MicroCouvertureLivre
