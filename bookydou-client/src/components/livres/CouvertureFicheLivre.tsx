import { type CSSProperties, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSourceImage } from '../../hooks/useSourceImage'
import { obtenirCouleurCouvertureRemplacement } from '../../utils/couleurCouverture'

type CouvertureFicheLivreProps = {
  livreId: number
  titre: string
  auteur: string
  imageUrl: string | null
}

// Sans image, la couverture reprend la couleur unie du livre dans la bibliothèque.
function CouvertureFicheLivre({ livreId, titre, auteur, imageUrl }: CouvertureFicheLivreProps) {
  const { t } = useTranslation()
  const source = useSourceImage(imageUrl)
  const [imageEnErreur, setImageEnErreur] = useState(false)

  useEffect(() => {
    setImageEnErreur(false)
  }, [imageUrl])

  if (source && !imageEnErreur) {
    return (
      <div className="fiche-livre-couverture">
        <img src={source} alt={t('bookDetail.coverAlt', { titre })} decoding="async" onError={() => setImageEnErreur(true)} />
      </div>
    )
  }

  return (
    <div
      className="fiche-livre-couverture fiche-livre-couverture-remplacement"
      style={{ '--couleur-couverture': obtenirCouleurCouvertureRemplacement(livreId) } as CSSProperties}
      aria-hidden="true"
    >
      <span className="fiche-livre-couverture-auteur">{auteur}</span>
      <span className="fiche-livre-couverture-titre">{titre}</span>
    </div>
  )
}

export default CouvertureFicheLivre
