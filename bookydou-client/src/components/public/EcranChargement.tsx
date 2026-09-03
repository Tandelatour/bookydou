import { Center, useComputedColorScheme } from '@mantine/core'
import { createPortal } from 'react-dom'
import '../../styles/ecran-chargement.css'

function EcranChargement() {
  const themeActif = useComputedColorScheme('light')
  const logoUrl = themeActif === 'dark'
    ? '/imageSite/LogoBookydouBannerSombre.svg'
    : '/imageSite/LogoBookydouBanner.svg'

  return createPortal((
    <Center className="ecran-chargement" aria-label="Chargement en cours" role="status">
      <div className="ecran-chargement-animation" aria-hidden="true">
        <div className="ecran-chargement-logo">
          <img src={logoUrl} alt="" />
        </div>
        <div className="ecran-chargement-livre">
          <img src="/animations/Book.svg" alt="" />
        </div>
        <div className="ecran-chargement-points">
          <span />
          <span />
          <span />
        </div>
      </div>
    </Center>
  ), document.body)
}

export default EcranChargement
