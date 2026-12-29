import { Button, FileButton } from '@mantine/core'
import { ImagePlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import CouvertureFicheLivre from './CouvertureFicheLivre'

type CouvertureModifiableProps = {
  livreId: number
  titre: string
  auteur: string
  imageUrl: string
  imageChoisie: File | null
  onImageChoisie: (image: File | null) => void
}

// L'image choisie s'affiche tout de suite ; elle n'est envoyée qu'à l'enregistrement.
function CouvertureModifiable({ livreId, titre, auteur, imageUrl, imageChoisie, onImageChoisie }: CouvertureModifiableProps) {
  const { t } = useTranslation()
  const [apercu, setApercu] = useState<string | null>(null)

  useEffect(() => {
    if (!imageChoisie) return
    const adresse = URL.createObjectURL(imageChoisie)
    setApercu(adresse)
    return () => {
      URL.revokeObjectURL(adresse)
      setApercu(null)
    }
  }, [imageChoisie])

  return (
    <div className="edition-livre-couverture">
      <CouvertureFicheLivre livreId={livreId} titre={titre} auteur={auteur} imageUrl={apercu ?? (imageUrl || null)} />
      <div className="edition-livre-couverture-textes">
        <span className="edition-livre-titre">{titre}</span>
        <span className="fiche-livre-auteur">{auteur}</span>
        <FileButton accept="image/jpeg,image/png,image/webp" onChange={(image) => image && onImageChoisie(image)}>
          {(proprietes) => (
            <Button {...proprietes} variant="light" color="forest" radius="xl" leftSection={<ImagePlus size={18} aria-hidden="true" />}>
              {t('bookEdit.changeCover')}
            </Button>
          )}
        </FileButton>
      </div>
    </div>
  )
}

export default CouvertureModifiable
