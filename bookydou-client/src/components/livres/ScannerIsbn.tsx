import { Alert, Button, Group, Loader, Modal, Select, Stack, Text } from '@mantine/core'
import { Camera, Check, FileScan, ImagePlus, ScanLine } from 'lucide-react'
import { type ChangeEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useScannerIsbn } from '../../hooks/useScannerIsbn'
import { reconnaitreIsbnDepuisImage } from '../../services/reconnaissanceIsbn'

type ScannerIsbnProps = {
  ouvert: boolean
  onFermer: () => void
  onIsbnDetecte: (isbn: string) => void
}

function ScannerIsbn({ ouvert, onFermer, onIsbnDetecte }: ScannerIsbnProps) {
  const { t } = useTranslation()
  const [messageCodeBarres, setMessageCodeBarres] = useState<string | null>(null)
  const [messageOcr, setMessageOcr] = useState<string | null>(null)
  const [imagePourOcr, setImagePourOcr] = useState<HTMLCanvasElement | null>(null)
  const [isbnDetecte, setIsbnDetecte] = useState<string | null>(null)
  const [estEnCoursOcr, setEstEnCoursOcr] = useState(false)
  const [progressionOcr, setProgressionOcr] = useState(0)
  const champPhotoRef = useRef<HTMLInputElement>(null)
  const {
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
  } = useScannerIsbn({
    ouvert,
    onCodeBarresNonIsbn: () => {
      setMessageCodeBarres(t('books.scanner.invalidBarcode'))
    },
    onIsbnDetecte: (isbn) => {
      console.info('[Scanner ISBN] Composant averti de la détection.', isbn)
      setIsbnDetecte(isbn)
      setMessageCodeBarres(null)

    },
  })

  useEffect(() => {
    if (!ouvert) {
      setMessageCodeBarres(null)
      setMessageOcr(null)
      setImagePourOcr(null)
      setIsbnDetecte(null)
      setEstEnCoursOcr(false)
      setProgressionOcr(0)
    }

  }, [ouvert])

  const validerScan = useCallback(() => {
    if (!isbnDetecte) {
      return
    }

    console.info('[Scanner ISBN] Recherche validÃ©e manuellement.', isbnDetecte)
    onIsbnDetecte(isbnDetecte)
  }, [isbnDetecte, onIsbnDetecte])

  const validerScanAuClavier = useCallback((evenement: KeyboardEvent<HTMLDivElement>) => {
    if (evenement.key !== 'Enter' && evenement.key !== ' ') {
      return
    }

    evenement.preventDefault()
    validerScan()
  }, [validerScan])

  const lancerOcrSurImage = useCallback(async (image: HTMLCanvasElement) => {
    setMessageOcr(null)
    setEstEnCoursOcr(true)
    setProgressionOcr(0)

    try {
      const isbn = await reconnaitreIsbnDepuisImage(image, setProgressionOcr)

      if (!isbn) {
        console.info('[Scanner ISBN] OCR terminé sans ISBN valide.')
        setMessageOcr(t('books.scanner.ocrNoResult'))
        return
      }

      console.info('[Scanner ISBN] ISBN trouvé par OCR.', isbn)
      setIsbnDetecte(isbn)
    }
    catch {
      setMessageOcr(t('books.scanner.ocrError'))
    }
    finally {
      setEstEnCoursOcr(false)
    }
  }, [t])

  const capturerImage = useCallback(async () => {
    const image = capturerImageFixe()

    if (!image) {
      console.warn('[Scanner ISBN] Capture manuelle impossible : vidéo sans image exploitable.')
      setMessageOcr(t('books.scanner.imageUnavailable'))
      return
    }

    console.info('[Scanner ISBN] Capture fixe depuis la caméra effectuée.', {
      hauteur: image.height,
      largeur: image.width,
    })
    setImagePourOcr(image)
    setMessageCodeBarres(null)
    setMessageOcr(null)

    const isbn = await lireCodeBarresDepuisImage(image)

    if (isbn) {
      console.info('[Scanner ISBN] ISBN trouvé sur la capture fixe.', isbn)
      setIsbnDetecte(isbn)
      return
    }

    console.info('[Scanner ISBN] Code-barres non lu, lancement de l OCR sur la capture caméra.')
    void lancerOcrSurImage(image)
  }, [capturerImageFixe, lancerOcrSurImage, lireCodeBarresDepuisImage, t])

  const lancerOcr = useCallback(() => {
    if (!imagePourOcr) {
      setMessageOcr(t('books.scanner.imageUnavailable'))
      return
    }

    void lancerOcrSurImage(imagePourOcr)
  }, [imagePourOcr, lancerOcrSurImage, t])

  const chargerPhoto = useCallback((evenement: ChangeEvent<HTMLInputElement>) => {
    const fichier = evenement.target.files?.[0]
    evenement.target.value = ''

    if (!fichier) {
      return
    }

    const url = URL.createObjectURL(fichier)
    const image = new Image()

    image.onload = async () => {
      URL.revokeObjectURL(url)
      const largeurMaximale = 2400
      const ratio = Math.min(1, largeurMaximale / image.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * ratio)
      canvas.height = Math.round(image.height * ratio)
      const contexte = canvas.getContext('2d', { willReadFrequently: true })

      if (!contexte) {
        setMessageOcr(t('books.scanner.imageUnavailable'))
        return
      }

      contexte.drawImage(image, 0, 0, canvas.width, canvas.height)
      arreterScanner()
      enregistrerImageFixe(canvas)
      setImagePourOcr(canvas)
      setMessageCodeBarres(null)
      setMessageOcr(null)
      setIsbnDetecte(null)

      console.info('[Scanner ISBN] Photo chargée pour analyse.', {
        hauteur: canvas.height,
        largeur: canvas.width,
        nom: fichier.name,
      })

      const isbn = await lireCodeBarresDepuisImage(canvas)

      if (isbn) {
        console.info('[Scanner ISBN] ISBN trouvé sur la photo.', isbn)
        setIsbnDetecte(isbn)
        return
      }

      void lancerOcrSurImage(canvas)
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      setMessageOcr(t('books.scanner.imageUnavailable'))
    }
    image.src = url
  }, [arreterScanner, enregistrerImageFixe, lancerOcrSurImage, lireCodeBarresDepuisImage, t])

  const relancerCamera = useCallback(() => {
    setImagePourOcr(null)
    setIsbnDetecte(null)
    setMessageOcr(null)
    setProgressionOcr(0)
    void demarrerScanner(cameraSelectionnee)
  }, [cameraSelectionnee, demarrerScanner])

  const messageErreurCamera = messageErreur === 'cameraPermissionDenied'
    ? t('books.scanner.permissionDenied')
    : messageErreur
      ? t('books.scanner.cameraUnavailable')
      : null

  return (
    <Modal
      opened={ouvert}
      onClose={onFermer}
      title={t('books.scanner.title')}
      centered
      size="lg"
      closeOnClickOutside={false}
    >
      <Stack gap="md">
        <Text className="espace-utilisateur-meta">
          {imageFixe ? t('books.scanner.fixedDescription') : t('books.scanner.description')}
        </Text>

        {cameras.length > 1 && !imageFixe ? (
          <Select
            label={t('books.scanner.cameraLabel')}
            value={cameraSelectionnee}
            data={cameras.map((camera) => ({ value: camera.id, label: camera.nom }))}
            onChange={(identifiant) => {
              if (identifiant) {
                changerCamera(identifiant)
              }
            }}
            radius="xl"
          />
        ) : null}

        {imageFixe ? (
          <div
            className={`scanner-isbn-apercu scanner-isbn-apercu-fixe${isbnDetecte ? ' scanner-isbn-apercu-validable' : ''}`}
            onClick={isbnDetecte ? validerScan : undefined}
            onKeyDown={isbnDetecte ? validerScanAuClavier : undefined}
            role={isbnDetecte ? 'button' : undefined}
            tabIndex={isbnDetecte ? 0 : undefined}
          >
            <img
              src={imageFixe}
              className="scanner-isbn-image-fixe"
              alt={t('books.scanner.fixedImageAlt')}
            />
          </div>
        ) : (
          <div className="scanner-isbn-apercu">
            <video
              ref={videoRef}
              className="scanner-isbn-video"
              autoPlay
              muted
              playsInline
            />
            <div className="scanner-isbn-cadre" aria-hidden="true" />
            {!estActif && estEnCoursDemarrage ? (
              <div className="scanner-isbn-etat">
                <Loader color="forest" />
                <Text>{t('books.scanner.starting')}</Text>
              </div>
            ) : null}
          </div>
        )}

        {isbnDetecte ? (
          <Alert color="green" radius="xl">
            {t('books.scanner.detected', { isbn: isbnDetecte })}
          </Alert>
        ) : null}

        {messageErreurCamera ? (
          <Alert color="red" radius="xl">
            {messageErreurCamera}
          </Alert>
        ) : null}

        {messageCodeBarres ? (
          <Alert color="orange" radius="xl">
            {messageCodeBarres}
          </Alert>
        ) : null}

        {messageOcr ? (
          <Alert color="orange" radius="xl">
            {messageOcr}
          </Alert>
        ) : null}

        {estEnCoursOcr ? (
          <Text className="espace-utilisateur-meta" aria-live="polite">
            {t('books.scanner.ocrProgress', { progression: Math.round(progressionOcr * 100) })}
          </Text>
        ) : null}

        <Group justify="space-between" className="scanner-isbn-actions">
          {!imageFixe ? (
            <Group>
              <Button
                variant="light"
                color="forest"
                radius="xl"
                leftSection={<Camera size={18} aria-hidden="true" />}
                disabled={!estActif}
                onClick={capturerImage}
              >
                {t('books.scanner.captureAction')}
              </Button>
              <Button
                variant="light"
                color="forest"
                radius="xl"
                leftSection={<ImagePlus size={18} aria-hidden="true" />}
                onClick={() => champPhotoRef.current?.click()}
              >
                {t('books.scanner.uploadAction')}
              </Button>
              <input
                ref={champPhotoRef}
                type="file"
                accept="image/*"
                className="scanner-isbn-champ-photo"
                onChange={chargerPhoto}
              />
            </Group>
          ) : isbnDetecte ? (
            <Group>
              <Button
                color="forest"
                radius="xl"
                leftSection={<Check size={18} aria-hidden="true" />}
                onClick={validerScan}
              >
                {t('books.scanner.confirmAction')}
              </Button>
              <Button
                variant="subtle"
                color="forest"
                radius="xl"
                onClick={relancerCamera}
              >
                {t('books.scanner.retryAction')}
              </Button>
            </Group>
          ) : (
            <Group>
              <Button
                variant="light"
                color="forest"
                radius="xl"
                leftSection={<FileScan size={18} aria-hidden="true" />}
                loading={estEnCoursOcr}
                onClick={() => {
                  void lancerOcr()
                }}
              >
                {t('books.scanner.ocrAction')}
              </Button>
              <Button
                variant="subtle"
                color="forest"
                radius="xl"
                onClick={relancerCamera}
              >
                {t('books.scanner.retryAction')}
              </Button>
            </Group>
          )}

          <Button
            variant="subtle"
            color="forest"
            radius="xl"
            leftSection={<Camera size={18} aria-hidden="true" />}
            onClick={onFermer}
          >
            {t('books.scanner.cancel')}
          </Button>
        </Group>

        <Text className="scanner-isbn-indication">
          <ScanLine size={16} aria-hidden="true" />
          {imageFixe ? t('books.scanner.fixedHint') : t('books.scanner.barcodeHint')}
        </Text>
      </Stack>
    </Modal>
  )
}

export default ScannerIsbn
