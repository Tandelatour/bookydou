import { BarcodeFormat, BrowserMultiFormatReader } from '@zxing/browser'
import { DecodeHintType } from '@zxing/library'
import { useCallback, useEffect, useRef, useState } from 'react'
import { readBarcodes } from 'zxing-wasm/reader'
import { estIsbnValide, extraireIsbnDepuisCodeBarres } from '../utils/isbn'

type UtilisateurCamera = {
  id: string
  nom: string
}

type CodeBarresDetecte = {
  rawValue: string
  format?: string
}

type DetecteurCodeBarresNatif = {
  detect: (source: HTMLVideoElement | HTMLCanvasElement) => Promise<CodeBarresDetecte[]>
}

function creerLecteurCodeBarres(): BrowserMultiFormatReader {
  return new BrowserMultiFormatReader(
    new Map<DecodeHintType, any>([
      [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13]],
      [DecodeHintType.TRY_HARDER, true],
    ]),
    { delayBetweenScanAttempts: 400 },
  )
}

type ConstructeurDetecteurCodeBarres = new (options?: {
  formats?: string[]
}) => DetecteurCodeBarresNatif

type ConstructeurDetecteurCodeBarresAvecFormats = ConstructeurDetecteurCodeBarres & {
  getSupportedFormats?: () => Promise<string[]>
}

type UseScannerIsbnOptions = {
  ouvert: boolean
  onCodeBarresNonIsbn: () => void
  onIsbnDetecte: (isbn: string) => void
}

const PREFIXE_LOG_SCANNER = '[Scanner ISBN]'

function journaliserScanner(message: string, donnees?: unknown) {
  if (!import.meta.env.DEV) {
    return
  }

  if (donnees === undefined) {
    console.info(`${PREFIXE_LOG_SCANNER} ${message}`)
    return
  }

  console.info(`${PREFIXE_LOG_SCANNER} ${message}`, donnees)
}

function arreterFluxVideo(video: HTMLVideoElement | null) {
  if (!video) {
    return
  }

  const flux = video.srcObject

  if (flux instanceof MediaStream) {
    flux.getTracks().forEach((piste) => {
      piste.stop()
    })
  }

  video.pause()
  video.srcObject = null
}

function capturerImageVideo(video: HTMLVideoElement): HTMLCanvasElement | null {
  if (video.videoWidth === 0 || video.videoHeight === 0) {
    return null
  }

  const largeurMaximale = 1600
  const ratio = Math.min(1, largeurMaximale / video.videoWidth)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(video.videoWidth * ratio)
  canvas.height = Math.round(video.videoHeight * ratio)

  const contexte = canvas.getContext('2d')

  if (!contexte) {
    return null
  }

  contexte.drawImage(video, 0, 0, canvas.width, canvas.height)
  return canvas
}

function capturerZoneScanner(video: HTMLVideoElement): HTMLCanvasElement | null {
  if (video.videoWidth === 0 || video.videoHeight === 0) {
    return null
  }

  // Le cadre visuel couvre environ 90 % de la largeur et 80 % de la hauteur.
  // Le livre peut ainsi rester plus loin de la webcam.
  const sourceX = Math.round(video.videoWidth * 0.05)
  const sourceY = Math.round(video.videoHeight * 0.1)
  const sourceWidth = Math.round(video.videoWidth * 0.9)
  const sourceHeight = Math.round(video.videoHeight * 0.8)
  const facteurAgrandissement = 2
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(sourceWidth * facteurAgrandissement)
  canvas.height = Math.round(sourceHeight * facteurAgrandissement)

  const contexte = canvas.getContext('2d', { willReadFrequently: true })

  if (!contexte) {
    return null
  }

  contexte.imageSmoothingEnabled = true
  contexte.imageSmoothingQuality = 'high'
  contexte.drawImage(
    video,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  )

  return canvas
}

function recadrerImageScanner(image: HTMLCanvasElement): HTMLCanvasElement | null {
  return recadrerCanvas(image, 0.05, 0.1, 0.9, 0.8, 2)
}

function recadrerCanvas(
  image: HTMLCanvasElement,
  positionX: number,
  positionY: number,
  largeurRelative: number,
  hauteurRelative: number,
  facteurAgrandissement: number,
): HTMLCanvasElement | null {
  const sourceX = Math.round(image.width * positionX)
  const sourceY = Math.round(image.height * positionY)
  const sourceWidth = Math.round(image.width * largeurRelative)
  const sourceHeight = Math.round(image.height * hauteurRelative)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(sourceWidth * facteurAgrandissement)
  canvas.height = Math.round(sourceHeight * facteurAgrandissement)

  const contexte = canvas.getContext('2d', { willReadFrequently: true })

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
    canvas.width,
    canvas.height,
  )

  return canvas
}

function capturerZonesScanner(video: HTMLVideoElement): HTMLCanvasElement[] {
  const image = capturerZoneScanner(video)

  if (!image) {
    return []
  }

  const zones = [image]
  const zoneInferieure = recadrerCanvas(image, 0.15, 0.35, 0.7, 0.55, 1)

  if (zoneInferieure) {
    zones.push(zoneInferieure)

    const zoneInferieureContrastee = creerVersionContraste(zoneInferieure)

    if (zoneInferieureContrastee) {
      zones.push(zoneInferieureContrastee)
    }
  }

  return zones
}

function creerVersionContraste(image: HTMLCanvasElement): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const contexte = canvas.getContext('2d', { willReadFrequently: true })

  if (!contexte) {
    return null
  }

  contexte.filter = 'grayscale(1) contrast(1.8)'
  contexte.drawImage(image, 0, 0)
  contexte.filter = 'none'
  return canvas
}

function codeErreurCamera(erreur: unknown): string {
  if (erreur && typeof erreur === 'object' && 'name' in erreur) {
    const nomErreur = erreur.name

    if (nomErreur === 'NotAllowedError' || nomErreur === 'PermissionDeniedError') {
      return 'cameraPermissionDenied'
    }
  }

  return 'cameraUnavailable'
}

function creerDetecteurCodeBarresWasm(): DetecteurCodeBarresNatif {
  journaliserScanner('Utilisation directe du lecteur ZXing-C++ WebAssembly.')

  return {
    detect: async (source) => {
      if (!(source instanceof HTMLCanvasElement)) {
        return []
      }

      const contexte = source.getContext('2d', { willReadFrequently: true })

      if (!contexte) {
        return []
      }

      const resultats = await readBarcodes(
        contexte.getImageData(0, 0, source.width, source.height),
        {
          formats: ['EAN13', 'EANUPC', 'ISBN', 'EAN8', 'UPCA', 'UPCE'],
          maxNumberOfSymbols: 4,
          minLineCount: 1,
          tryDownscale: false,
          tryHarder: true,
          tryInvert: true,
          tryRotate: true,
        },
      )

      return resultats.map((resultat) => ({
        format: resultat.format,
        rawValue: resultat.text,
      }))
    },
  }
}

async function creerDetecteurCodeBarresNatif(): Promise<DetecteurCodeBarresNatif> {
  const constructeur = (globalThis as typeof globalThis & {
    BarcodeDetector?: ConstructeurDetecteurCodeBarresAvecFormats
  }).BarcodeDetector

  if (!constructeur) {
    journaliserScanner('BarcodeDetector indisponible, utilisation de ZXing-C++ direct.')
    return creerDetecteurCodeBarresWasm()
  }

  try {
    if (!constructeur.getSupportedFormats) {
      journaliserScanner('BarcodeDetector ne permet pas de vérifier ses formats, utilisation du polyfill.')
      return creerDetecteurCodeBarresWasm()
    }

    const formats = await constructeur.getSupportedFormats()
    journaliserScanner('Formats BarcodeDetector disponibles.', formats)

    if (!formats.includes('ean_13')) {
      journaliserScanner('EAN-13 non supporté par BarcodeDetector, utilisation du polyfill.')
      return creerDetecteurCodeBarresWasm()
    }

    journaliserScanner('Lecteur BarcodeDetector sélectionné pour EAN-13.')
    return new constructeur({ formats: ['ean_13'] })
  }
  catch (erreur) {
    console.warn(`${PREFIXE_LOG_SCANNER} Impossible d'initialiser BarcodeDetector, utilisation de ZXing-C++ direct.`, erreur)
    return creerDetecteurCodeBarresWasm()
  }
}

function estProbablementMobile(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

function obtenirContraintesVideo(identifiantCamera?: string): MediaStreamConstraints {
  const cameraArriereMobile = estProbablementMobile() && !identifiantCamera

  return {
    audio: false,
    video: {
      deviceId: identifiantCamera ? { exact: identifiantCamera } : undefined,
      facingMode: cameraArriereMobile ? { ideal: 'environment' } : undefined,
      height: { ideal: 1080 },
      width: { ideal: 1920 },
    },
  }
}

async function activerAutofocusContinu(flux: MediaStream): Promise<void> {
  const piste = flux.getVideoTracks()[0]

  if (!piste) {
    return
  }

  // Certains navigateurs ne proposent pas getCapabilities : la caméra doit fonctionner quand même.
  const capacites = piste.getCapabilities?.() as (MediaTrackCapabilities & {
    focusMode?: string[]
  }) | undefined

  if (!capacites?.focusMode?.includes('continuous')) {
    journaliserScanner('Autofocus continu indisponible sur cette caméra.')
    return
  }

  try {
    await piste.applyConstraints({
      advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
    })
    journaliserScanner('Autofocus continu activé.')
  }
  catch (erreur) {
    journaliserScanner('Autofocus continu non activé.', erreur)
  }
}

export function useScannerIsbn({
  ouvert,
  onCodeBarresNonIsbn,
  onIsbnDetecte,
}: UseScannerIsbnOptions) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlesRef = useRef<{ stop: () => void } | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const sessionRef = useRef(0)
  const canvasImageFixeRef = useRef<HTMLCanvasElement | null>(null)
  const onCodeBarresNonIsbnRef = useRef(onCodeBarresNonIsbn)
  const onIsbnDetecteRef = useRef(onIsbnDetecte)
  const nombreTentativesSansResultatRef = useRef(0)
  const [cameras, setCameras] = useState<UtilisateurCamera[]>([])
  const [cameraSelectionnee, setCameraSelectionnee] = useState('')
  const [estEnCoursDemarrage, setEstEnCoursDemarrage] = useState(false)
  const [estActif, setEstActif] = useState(false)
  const [imageFixe, setImageFixe] = useState<string | null>(null)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  onCodeBarresNonIsbnRef.current = onCodeBarresNonIsbn
  onIsbnDetecteRef.current = onIsbnDetecte

  const arreterScanner = useCallback(() => {
    sessionRef.current += 1
    controlesRef.current?.stop()
    controlesRef.current = null

    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    setEstActif(false)
    arreterFluxVideo(videoRef.current)
  }, [])

  const enregistrerImageFixe = useCallback((canvas: HTMLCanvasElement) => {
    canvasImageFixeRef.current = canvas
    setImageFixe(canvas.toDataURL('image/jpeg', 0.9))
  }, [])

  const capturerImageFixe = useCallback((): HTMLCanvasElement | null => {
    const video = videoRef.current

    if (!video) {
      return null
    }

    const canvas = capturerImageVideo(video)

    if (!canvas) {
      return null
    }

    enregistrerImageFixe(canvas)
    arreterScanner()
    return canvas
  }, [arreterScanner, enregistrerImageFixe])

  const lireCodeBarresDepuisImage = useCallback(async (image: HTMLCanvasElement): Promise<string | null> => {
    const detecteur = await creerDetecteurCodeBarresNatif()
    const imagesAAnalyser = [image]
    const imageRecadree = recadrerImageScanner(image)
    const imageInferieure = recadrerCanvas(image, 0.15, 0.35, 0.7, 0.55, 1)

    if (imageRecadree) {
      imagesAAnalyser.push(imageRecadree)
    }

    if (imageInferieure) {
      imagesAAnalyser.push(imageInferieure)

      const imageInferieureContrastee = creerVersionContraste(imageInferieure)

      if (imageInferieureContrastee) {
        imagesAAnalyser.push(imageInferieureContrastee)
      }
    }

    for (const imageAAnalyser of imagesAAnalyser) {
      try {
        const resultats = await detecteur.detect(imageAAnalyser)

        for (const resultat of resultats) {
          journaliserScanner('Code-barres détecté sur une image fixe.', {
            format: resultat.format,
            valeur: resultat.rawValue,
          })
          const isbn = extraireIsbnDepuisCodeBarres(resultat.rawValue)

          if (isbn) {
            return isbn
          }
        }
      }
      catch (erreur) {
        journaliserScanner('Échec de lecture du code-barres sur une image fixe.', erreur)
      }
    }

    journaliserScanner('Aucun code-barres lisible sur l\'image fixe.')
    return null
  }, [])

  const demarrerScanner = useCallback(async (identifiantCamera?: string) => {
    const video = videoRef.current

    if (!video) {
      return
    }

    arreterScanner()
    canvasImageFixeRef.current = null
    setImageFixe(null)
    setMessageErreur(null)
    setEstEnCoursDemarrage(true)
    const session = sessionRef.current
    let dernierCodeBarresJournalise: string | null = null
    let erreurDetectionNativeJournalisee = false

    function traiterValeurDetectee(valeur: string, source: string) {
      if (sessionRef.current !== session) {
        return
      }

      if (dernierCodeBarresJournalise !== valeur) {
        dernierCodeBarresJournalise = valeur
        journaliserScanner(`Valeur détectée par ${source}.`, valeur)
      }

      const isbn = extraireIsbnDepuisCodeBarres(valeur)

      if (isbn && estIsbnValide(isbn)) {
        journaliserScanner('ISBN valide détecté.', { isbn, source })
        const image = capturerImageVideo(video!)

        if (image) {
          enregistrerImageFixe(image)
          journaliserScanner('Capture fixe enregistrée.', {
            hauteur: image.height,
            largeur: image.width,
          })
        }
        else {
          console.warn(`${PREFIXE_LOG_SCANNER} Capture fixe impossible après détection.`)
        }

        arreterScanner()
        onIsbnDetecteRef.current(isbn)
        return
      }

      journaliserScanner('Code détecté mais rejeté : ce n’est pas un ISBN EAN-13 978/979.', valeur)
      onCodeBarresNonIsbnRef.current()
    }

    try {
      const detecteurNatif = await creerDetecteurCodeBarresNatif()

      if (detecteurNatif) {
        journaliserScanner('Démarrage du flux vidéo avec ZXing-C++ WebAssembly.', {
          camera: identifiantCamera ?? 'automatique',
        })
        const flux = await navigator.mediaDevices.getUserMedia(
          obtenirContraintesVideo(identifiantCamera),
        )
        await activerAutofocusContinu(flux)

        if (sessionRef.current !== session) {
          flux.getTracks().forEach((piste) => piste.stop())
          return
        }

        video.srcObject = flux
        await video.play()
        setEstActif(true)
        journaliserScanner('Caméra active.', {
          hauteur: video.videoHeight,
          largeur: video.videoWidth,
        })

        let analyseEnCours = false
        let prochaineAnalyse = 0
        let nombreAnalyses = 0
        const analyserImage = async () => {
          if (sessionRef.current !== session) {
            return
          }

          const maintenant = performance.now()

          if (!analyseEnCours && maintenant >= prochaineAnalyse) {
            analyseEnCours = true
            prochaineAnalyse = maintenant + 500
            nombreAnalyses += 1

            try {
              const capture = capturerZoneScanner(video)
              const resultats = await detecteurNatif.detect(capture ?? video)
              const valeur = resultats[0]?.rawValue

              if (valeur) {
                journaliserScanner('Code-barres détecté par ZXing-C++.', {
                  format: resultats[0]?.format,
                  valeur,
                })
                traiterValeurDetectee(valeur, 'ZXing-C++ WebAssembly')
              }
              else if (nombreAnalyses % 10 === 0) {
                journaliserScanner('ZXing-C++ cherche encore un code-barres.', {
                  tentatives: nombreAnalyses,
                })
              }
            }
            catch (erreur) {
              if (!erreurDetectionNativeJournalisee) {
                erreurDetectionNativeJournalisee = true
                console.warn(`${PREFIXE_LOG_SCANNER} ZXing-C++ n’a pas pu analyser la vidéo.`, erreur)
              }
            }
            finally {
              analyseEnCours = false
            }
          }

          if (sessionRef.current === session) {
            animationFrameRef.current = window.requestAnimationFrame(() => {
              void analyserImage()
            })
          }
        }

        animationFrameRef.current = window.requestAnimationFrame(() => {
          void analyserImage()
        })
        return
      }

      const lecteur = creerLecteurCodeBarres()
      const flux = await navigator.mediaDevices.getUserMedia(obtenirContraintesVideo(identifiantCamera))
      await activerAutofocusContinu(flux)

      if (sessionRef.current !== session) {
        flux.getTracks().forEach((piste) => piste.stop())
        return
      }

      video.srcObject = flux
      await video.play()
      setEstActif(true)
      journaliserScanner('Caméra active avec ZXing manuel, sans boucle interne.', {
        camera: identifiantCamera ?? 'automatique',
        hauteur: video.videoHeight,
        largeur: video.videoWidth,
      })

      let analyseEnCours = false
      let prochaineAnalyse = 0
      let premiereCaptureJournalisee = false
      let indexZone = 0

      const analyserImage = () => {
        if (sessionRef.current !== session) {
          return
        }

        const maintenant = performance.now()

        if (!analyseEnCours && maintenant >= prochaineAnalyse) {
          analyseEnCours = true
          prochaineAnalyse = maintenant + 500

          try {
            const captures = capturerZonesScanner(video)
            const capture = captures.length > 0
              ? captures[indexZone % captures.length]
              : null
            indexZone += 1

            if (capture) {
              if (!premiereCaptureJournalisee) {
                premiereCaptureJournalisee = true
                journaliserScanner('Analyse ZXing de la zone cadrée.', {
                  hauteur: capture.height,
                  largeur: capture.width,
                  zones: captures.length,
                })
              }

              try {
                const resultat = lecteur.decodeFromCanvas(capture)
                nombreTentativesSansResultatRef.current = 0
                traiterValeurDetectee(resultat.getText(), 'ZXing')
              }
              catch (erreur) {
                nombreTentativesSansResultatRef.current += 1

                if (nombreTentativesSansResultatRef.current % 10 === 0) {
                  journaliserScanner('ZXing cherche encore un code-barres.', {
                    tentatives: nombreTentativesSansResultatRef.current,
                    erreur: erreur instanceof Error ? erreur.name : erreur,
                  })
                }
              }
            }
          }
          finally {
            analyseEnCours = false
          }
        }

        if (sessionRef.current === session) {
          animationFrameRef.current = window.requestAnimationFrame(analyserImage)
        }
      }

      animationFrameRef.current = window.requestAnimationFrame(analyserImage)
    }
    catch (erreur) {
      if (sessionRef.current === session) {
        console.error(`${PREFIXE_LOG_SCANNER} Erreur de démarrage ou de lecture.`, erreur)
        setMessageErreur(codeErreurCamera(erreur))
        arreterFluxVideo(video)
      }
    }
    finally {
      if (sessionRef.current === session) {
        setEstEnCoursDemarrage(false)
      }
    }
  }, [arreterScanner, enregistrerImageFixe])

  useEffect(() => {
    if (!ouvert) {
      arreterScanner()
      canvasImageFixeRef.current = null
      setImageFixe(null)
      return
    }

    let actif = true

    async function initialiser() {
      setMessageErreur(null)
      setEstEnCoursDemarrage(true)

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('cameraUnavailable')
        }

        const fluxAutorisation = await navigator.mediaDevices.getUserMedia(
          obtenirContraintesVideo(),
        )
        fluxAutorisation.getTracks().forEach((piste) => {
          piste.stop()
        })

        const peripheriques = await navigator.mediaDevices.enumerateDevices()
        const camerasDisponibles = peripheriques
          .filter((peripherique) => peripherique.kind === 'videoinput')
          .map((peripherique, index) => ({
            id: peripherique.deviceId,
            nom: peripherique.label || `Caméra ${index + 1}`,
          }))

        if (!actif || camerasDisponibles.length === 0) {
          throw new Error('cameraUnavailable')
        }

        const cameraArriere = camerasDisponibles.find((camera) => {
          const nom = camera.nom.toLowerCase()
          return nom.includes('back')
            || nom.includes('rear')
            || nom.includes('environment')
            || nom.includes('arrière')
            || nom.includes('arriere')
        })
        const cameraSelectionnable = estProbablementMobile() && cameraArriere
          ? [cameraArriere]
          : camerasDisponibles
        const premiereCamera = estProbablementMobile()
          ? cameraArriere
          : camerasDisponibles[0]
        setCameras(cameraSelectionnable)
        setCameraSelectionnee(premiereCamera?.id ?? '')
        await demarrerScanner(premiereCamera?.id)
      }
      catch (erreur) {
        if (actif) {
          setMessageErreur(codeErreurCamera(erreur))
          setEstEnCoursDemarrage(false)
        }
      }
    }

    void initialiser()

    return () => {
      actif = false
      arreterScanner()
    }
  }, [arreterScanner, demarrerScanner, ouvert])

  const changerCamera = useCallback((identifiantCamera: string) => {
    setCameraSelectionnee(identifiantCamera)
    void demarrerScanner(identifiantCamera)
  }, [demarrerScanner])

  return {
    arreterScanner,
    cameraSelectionnee,
    cameras,
    capturerImageFixe,
    changerCamera,
    demarrerScanner,
    enregistrerImageFixe,
    estActif,
    estEnCoursDemarrage,
    imageFixe,
    lireCodeBarresDepuisImage,
    messageErreur,
    videoRef,
  }
}
