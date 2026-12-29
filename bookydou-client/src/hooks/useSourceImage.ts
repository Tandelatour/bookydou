import { useEffect, useState } from 'react'
import { chargerImageProtegee, extraireCheminImageProtegee } from '../services/images'

// Donne l'adresse à afficher dans une balise d'image. Une balise ne peut pas transmettre la connexion à l'API :
// les images protégées sont donc téléchargées avec le jeton, puis affichées depuis la mémoire.
// Renvoie null tant que l'image n'est pas prête, ou si elle est indisponible.
export function useSourceImage(imageUrl: string | null | undefined): string | null {
  const chemin = extraireCheminImageProtegee(imageUrl)
  const [imageChargee, setImageChargee] = useState<{ chemin: string, source: string } | null>(null)

  useEffect(() => {
    if (!chemin) return

    const annulation = new AbortController()
    let source: string | null = null

    chargerImageProtegee(chemin, annulation.signal).then(
      (image) => {
        if (annulation.signal.aborted) return
        source = URL.createObjectURL(image)
        setImageChargee({ chemin, source })
      },
      () => {
        // Image indisponible : le composant affiche son visuel de remplacement.
      },
    )

    return () => {
      annulation.abort()
      if (source) URL.revokeObjectURL(source)
      setImageChargee(null)
    }
  }, [chemin])

  if (!chemin) return imageUrl || null
  return imageChargee?.chemin === chemin ? imageChargee.source : null
}
