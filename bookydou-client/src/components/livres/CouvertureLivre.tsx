import { useEffect, useState } from 'react'
import { useSourceImage } from '../../hooks/useSourceImage'

type CouvertureLivreProps = {
  format?: 'compact' | 'standard' | 'medium'
  imageUrl: string | null | undefined
  titre: string
}

function CouvertureLivre({
  format = 'standard',
  imageUrl,
  titre,
}: CouvertureLivreProps) {
  const source = useSourceImage(imageUrl)
  const [imageEnErreur, setImageEnErreur] = useState(false)
  const classeFormat = `couverture-livre couverture-livre-${format}`

  useEffect(() => {
    setImageEnErreur(false)
  }, [imageUrl])

  if (!source || imageEnErreur) {
    return (
      <div className={`${classeFormat} couverture-livre-vide`} aria-label={`Couverture indisponible pour ${titre}`}>
        <span className="couverture-livre-placeholder">{titre}</span>
      </div>
    )
  }

  return (
    <div className={classeFormat}>
      <img
        src={source}
        alt={`Couverture de ${titre}`}
        loading="lazy"
        decoding="async"
        onError={() => {
          setImageEnErreur(true)
        }}
      />
    </div>
  )
}

export default CouvertureLivre
