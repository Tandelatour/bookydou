const TAILLE_IMAGE_PROFIL = 512
const TYPE_IMAGE_PROFIL = 'image/jpeg'
const QUALITE_IMAGE_PROFIL = 0.9

type ZoneRecadreePixels = {
  height: number
  width: number
  x: number
  y: number
}

type GenererImageProfilRecadreeOptions = {
  imageSourceUrl: string
  nomFichierSource: string
  rotation: number
  zoneRecadreePixels: ZoneRecadreePixels
}

export async function genererImageProfilRecadree({
  imageSourceUrl,
  nomFichierSource,
  rotation,
  zoneRecadreePixels,
}: GenererImageProfilRecadreeOptions) {
  const image = await chargerImage(imageSourceUrl)
  const rotationEnRadians = convertirDegresEnRadians(rotation)
  const dimensionsRotation = calculerDimensionsRotation(
    image.width,
    image.height,
    rotationEnRadians,
  )

  const canevasRotation = document.createElement('canvas')
  canevasRotation.width = Math.ceil(dimensionsRotation.largeur)
  canevasRotation.height = Math.ceil(dimensionsRotation.hauteur)

  const contexteRotation = canevasRotation.getContext('2d')

  if (!contexteRotation) {
    throw new Error("Impossible de préparer l'image pour le recadrage.")
  }

  contexteRotation.translate(canevasRotation.width / 2, canevasRotation.height / 2)
  contexteRotation.rotate(rotationEnRadians)
  contexteRotation.drawImage(image, -image.width / 2, -image.height / 2)
  contexteRotation.setTransform(1, 0, 0, 1, 0, 0)

  const canevasFinal = document.createElement('canvas')
  canevasFinal.width = TAILLE_IMAGE_PROFIL
  canevasFinal.height = TAILLE_IMAGE_PROFIL

  const contexteFinal = canevasFinal.getContext('2d')

  if (!contexteFinal) {
    throw new Error("Impossible de générer l'image recadrée.")
  }

  contexteFinal.imageSmoothingEnabled = true
  contexteFinal.imageSmoothingQuality = 'high'
  contexteFinal.drawImage(
    canevasRotation,
    Math.round(zoneRecadreePixels.x),
    Math.round(zoneRecadreePixels.y),
    Math.max(1, Math.round(zoneRecadreePixels.width)),
    Math.max(1, Math.round(zoneRecadreePixels.height)),
    0,
    0,
    TAILLE_IMAGE_PROFIL,
    TAILLE_IMAGE_PROFIL,
  )

  const blob = await convertirCanevasEnBlob(
    canevasFinal,
    TYPE_IMAGE_PROFIL,
    QUALITE_IMAGE_PROFIL,
  )

  return new File(
    [blob],
    construireNomFichierRecadre(nomFichierSource),
    {
      type: TYPE_IMAGE_PROFIL,
      lastModified: Date.now(),
    },
  )
}

function convertirDegresEnRadians(degres: number) {
  return (degres * Math.PI) / 180
}

function calculerDimensionsRotation(largeur: number, hauteur: number, rotation: number) {
  return {
    largeur:
      Math.abs(Math.cos(rotation) * largeur) + Math.abs(Math.sin(rotation) * hauteur),
    hauteur:
      Math.abs(Math.sin(rotation) * largeur) + Math.abs(Math.cos(rotation) * hauteur),
  }
}

function chargerImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', () => reject(new Error("Impossible de charger l'image.")))
    image.src = url
  })
}

function convertirCanevasEnBlob(canevas: HTMLCanvasElement, type: string, qualite: number) {
  return new Promise<Blob>((resolve, reject) => {
    canevas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('La génération de la miniature a échoué.'))
        return
      }

      resolve(blob)
    }, type, qualite)
  })
}

function construireNomFichierRecadre(nomFichierSource: string) {
  const nomSansExtension = nomFichierSource.replace(/\.[^.]+$/, '').trim()
  const base = nomSansExtension.length > 0 ? nomSansExtension : 'profil'
  return `${base}-profil.jpg`
}
