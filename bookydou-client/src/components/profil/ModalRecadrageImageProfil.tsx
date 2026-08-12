import { Alert, Button, Group, Modal, Slider, Stack, Text } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'
import 'react-easy-crop/react-easy-crop.css'
import { useTranslation } from 'react-i18next'
import { genererImageProfilRecadree } from '../../utils/imageProfil'

type ModalRecadrageImageProfilProps = {
  estOuverte: boolean
  imageSourceUrl: string | null
  nomFichierSource: string | null
  onAnnuler: () => void
  onValider: (fichierImageRecadree: File) => void
}

function ModalRecadrageImageProfil({
  estOuverte,
  imageSourceUrl,
  nomFichierSource,
  onAnnuler,
  onValider,
}: ModalRecadrageImageProfilProps) {
  const { t } = useTranslation()
  const [positionRecadrage, setPositionRecadrage] = useState({ x: 0, y: 0 })
  const [niveauZoom, setNiveauZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [zoneRecadreePixels, setZoneRecadreePixels] = useState<Area | null>(null)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [estEnCoursValidation, setEstEnCoursValidation] = useState(false)

  useEffect(() => {
    if (!estOuverte) {
      return
    }

    setPositionRecadrage({ x: 0, y: 0 })
    setNiveauZoom(1)
    setRotation(0)
    setZoneRecadreePixels(null)
    setMessageErreur(null)
  }, [estOuverte, imageSourceUrl])

  async function validerRecadrage() {
    if (!imageSourceUrl || !nomFichierSource || !zoneRecadreePixels) {
      return
    }

    setEstEnCoursValidation(true)
    setMessageErreur(null)

    try {
      const fichierImageRecadree = await genererImageProfilRecadree({
        imageSourceUrl,
        nomFichierSource,
        rotation,
        zoneRecadreePixels,
      })

      onValider(fichierImageRecadree)
    }
    catch {
      setMessageErreur(t('profile.cropError'))
    }
    finally {
      setEstEnCoursValidation(false)
    }
  }

  return (
    <Modal
      opened={estOuverte}
      onClose={onAnnuler}
      title={t('profile.cropTitle')}
      centered
      radius="xl"
      size="xl"
      classNames={{ body: 'profil-recadrage-modal-corps' }}
    >
      <Stack gap="md">
        <Text className="espace-utilisateur-meta">{t('profile.cropDescription')}</Text>

        <div className="profil-recadrage-zone">
          {imageSourceUrl ? (
            <Cropper
              image={imageSourceUrl}
              crop={positionRecadrage}
              zoom={niveauZoom}
              rotation={rotation}
              aspect={1}
              objectFit="contain"
              onCropChange={setPositionRecadrage}
              onCropComplete={(_, zonePixels) => {
                setZoneRecadreePixels(zonePixels)
              }}
              onRotationChange={setRotation}
              onZoomChange={setNiveauZoom}
            />
          ) : null}
        </div>

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        <div className="profil-recadrage-controles">
          <Stack gap="xs">
            <Group justify="space-between" gap="md">
              <Text className="espace-utilisateur-texte">{t('profile.cropZoom')}</Text>
              <Text className="espace-utilisateur-meta">{niveauZoom.toFixed(2)}x</Text>
            </Group>
            <Slider
              min={1}
              max={3}
              step={0.05}
              value={niveauZoom}
              onChange={setNiveauZoom}
              color="forest"
              radius="xl"
            />
          </Stack>

          <Stack gap="xs">
            <Group justify="space-between" gap="md">
              <Text className="espace-utilisateur-texte">{t('profile.cropRotation')}</Text>
              <Text className="espace-utilisateur-meta">{Math.round(rotation)}°</Text>
            </Group>
            <Slider
              min={0}
              max={360}
              step={1}
              value={rotation}
              onChange={setRotation}
              color="forest"
              radius="xl"
            />
          </Stack>
        </div>

        <Group justify="flex-end">
          <Button radius="xl" variant="light" color="forest" onClick={onAnnuler}>
            {t('profile.cancel')}
          </Button>
          <Button
            radius="xl"
            color="forest"
            loading={estEnCoursValidation}
            onClick={() => {
              void validerRecadrage()
            }}
          >
            {t('profile.cropValidate')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default ModalRecadrageImageProfil
