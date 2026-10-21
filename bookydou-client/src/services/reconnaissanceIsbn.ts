import { extraireIsbnDepuisTexte } from '../utils/isbn'

type ProgressionOcr = (progression: number) => void

export async function reconnaitreIsbnDepuisImage(
  image: HTMLCanvasElement,
  onProgression?: ProgressionOcr,
): Promise<string | null> {
  const { createWorker, PSM } = await import('tesseract.js')
  const worker = await createWorker('eng', undefined, {
    logger: ({ progress }) => {
      onProgression?.(progress)
    },
  })

  try {
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789Xx- ',
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    })

    const images = creerVariantesImage(image)

    for (const [index, imageAAnalyser] of images.entries()) {
      const resultat = await worker.recognize(imageAAnalyser)
      const isbn = extraireIsbnDepuisTexte(resultat.data.text)

      if (isbn) {
        return isbn
      }

      onProgression?.((index + 1) / images.length)
    }

    return null
  }
  finally {
    await worker.terminate()
  }
}

function creerVariantesImage(image: HTMLCanvasElement): HTMLCanvasElement[] {
  const imageZoneIsbn = creerZoneImage(
    image,
    0.16,
    0.14,
    0.68,
    0.72,
    Math.max(2, Math.min(3, 3000 / image.width)),
  )
  const imageRecadree = document.createElement('canvas')
  const sourceY = Math.round(image.height * 0.16)
  const sourceHeight = Math.round(image.height * 0.68)
  const facteur = Math.min(1.5, 1800 / image.width)
  imageRecadree.width = Math.round(image.width * facteur)
  imageRecadree.height = Math.round(sourceHeight * facteur)

  const contexteRecadre = imageRecadree.getContext('2d')
  contexteRecadre?.drawImage(
    image,
    0,
    sourceY,
    image.width,
    sourceHeight,
    0,
    0,
    imageRecadree.width,
    imageRecadree.height,
  )

  const imageContrastee = document.createElement('canvas')
  imageContrastee.width = imageRecadree.width
  imageContrastee.height = imageRecadree.height
  const contexteContraste = imageContrastee.getContext('2d', { willReadFrequently: true })
  contexteContraste?.drawImage(imageRecadree, 0, 0)

  if (contexteContraste) {
    const donnees = contexteContraste.getImageData(
      0,
      0,
      imageContrastee.width,
      imageContrastee.height,
    )

    for (let index = 0; index < donnees.data.length; index += 4) {
      const gris = Math.round(
        donnees.data[index] * 0.299
        + donnees.data[index + 1] * 0.587
        + donnees.data[index + 2] * 0.114,
      )
      const contraste = Math.max(0, Math.min(255, (gris - 105) * 1.8 + 128))
      donnees.data[index] = contraste
      donnees.data[index + 1] = contraste
      donnees.data[index + 2] = contraste
    }

    contexteContraste.putImageData(donnees, 0, 0)
  }

  const variantes = [imageZoneIsbn, imageRecadree, imageContrastee, image]
    .filter((variante): variante is HTMLCanvasElement => variante !== null)

  return variantes
}

function creerZoneImage(
  image: HTMLCanvasElement,
  positionX: number,
  positionY: number,
  largeurRelative: number,
  hauteurRelative: number,
  facteur: number,
): HTMLCanvasElement | null {
  const sourceX = Math.round(image.width * positionX)
  const sourceY = Math.round(image.height * positionY)
  const sourceWidth = Math.round(image.width * largeurRelative)
  const sourceHeight = Math.round(image.height * hauteurRelative)
  const zone = document.createElement('canvas')
  zone.width = Math.round(sourceWidth * facteur)
  zone.height = Math.round(sourceHeight * facteur)
  const contexte = zone.getContext('2d')

  if (!contexte) {
    return null
  }

  contexte.imageSmoothingEnabled = true
  contexte.imageSmoothingQuality = 'high'
  contexte.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    zone.width,
    zone.height,
  )

  return zone
}
