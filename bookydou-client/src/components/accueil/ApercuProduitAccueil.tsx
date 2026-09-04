import { ActionIcon, Group } from '@mantine/core'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

const imagesApercuAccueil = [
  '/imageSite/apercu-accueil-bookydou.webp',
  '/imageSite/apercu-accueil-bookydou-1.webp',
  '/imageSite/apercu-accueil-bookydou-2.webp',
]

function ApercuProduitAccueil() {
  const { t } = useTranslation()
  const [indexImageActive, setIndexImageActive] = useState(0)
  const [defilementEnPause, setDefilementEnPause] = useState(false)

  useEffect(() => {
    if (defilementEnPause) {
      return
    }

    const minuteurDefilement = window.setInterval(() => {
      changerImageActive(1)
    }, 4500)

    return () => {
      window.clearInterval(minuteurDefilement)
    }
  }, [defilementEnPause])

  function changerImageActive(decalage: number) {
    setIndexImageActive((indexActuel) => (
      indexActuel + decalage + imagesApercuAccueil.length
    ) % imagesApercuAccueil.length)
  }

  return (
    <figure
      className="apercu-produit"
      aria-label={t('preview.ariaLabel')}
      onMouseEnter={() => {
        setDefilementEnPause(true)
      }}
      onMouseLeave={() => {
        setDefilementEnPause(false)
      }}
      onFocus={() => {
        setDefilementEnPause(true)
      }}
      onBlur={() => {
        setDefilementEnPause(false)
      }}
    >
      <div className="apercu-produit-fenetre">
        <div
          className="apercu-produit-piste"
          style={{ transform: `translateX(-${indexImageActive * 100}%)` }}
        >
          {imagesApercuAccueil.map((imageApercu, indexImage) => (
            <img
              key={imageApercu}
              className="apercu-produit-image"
              src={imageApercu}
              alt={t('preview.imageAlt', { numero: indexImage + 1 })}
              decoding="async"
              fetchPriority={indexImage === 0 ? 'high' : 'low'}
              loading={indexImage === 0 ? 'eager' : 'lazy'}
            />
          ))}
        </div>
      </div>

      <Group justify="space-between" align="center" className="apercu-produit-controles">
        <Group gap="xs" className="apercu-produit-points">
          {imagesApercuAccueil.map((imageApercu, indexImage) => (
            <button
              key={imageApercu}
              type="button"
              className={`apercu-produit-point${indexImage === indexImageActive ? ' apercu-produit-point-actif' : ''}`}
              aria-label={t('preview.goToSlide', { numero: indexImage + 1 })}
              aria-current={indexImage === indexImageActive}
              onClick={() => {
                setIndexImageActive(indexImage)
              }}
            />
          ))}
        </Group>

        <Group gap="xs">
          <ActionIcon
            radius="xl"
            variant="subtle"
            color="forest"
            className="apercu-produit-bouton"
            aria-label={t('preview.previousSlide')}
            onClick={() => {
              changerImageActive(-1)
            }}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </ActionIcon>
          <ActionIcon
            radius="xl"
            variant="subtle"
            color="forest"
            className="apercu-produit-bouton"
            aria-label={t('preview.nextSlide')}
            onClick={() => {
              changerImageActive(1)
            }}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </ActionIcon>
        </Group>
      </Group>
    </figure>
  )
}

export default ApercuProduitAccueil
