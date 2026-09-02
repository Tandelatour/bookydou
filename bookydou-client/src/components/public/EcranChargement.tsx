import { Center } from '@mantine/core'
import '../../styles/ecran-chargement.css'

function EcranChargement() {
  return (
    <Center className="ecran-chargement" aria-label="Chargement en cours" role="status">
      <div className="ecran-chargement-animation" aria-hidden="true">
        <div className="ecran-chargement-logo">
          <img src="/imageSite/LogoBookydouBanner.svg" alt="" />
        </div>
        <div className="ecran-chargement-points">
          <span />
          <span />
          <span />
        </div>
      </div>
    </Center>
  )
}

export default EcranChargement
