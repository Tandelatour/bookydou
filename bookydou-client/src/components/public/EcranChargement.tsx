import { Center } from '@mantine/core'
import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
import '../../styles/ecran-chargement.css'

type EcranChargementProps = {
  delaiMs?: number
  pleinEcran?: boolean
}

export const DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS = 400

function EcranChargement({ delaiMs = 200, pleinEcran = false }: EcranChargementProps) {
  const [afficher, setAfficher] = useState(delaiMs === 0)

  useEffect(() => {
    if (delaiMs === 0) {
      return
    }

    const minuteur = window.setTimeout(() => setAfficher(true), delaiMs)
    return () => window.clearTimeout(minuteur)
  }, [delaiMs])

  if (!afficher) {
    return null
  }

  const contenu = (
    <Center
      className={`ecran-chargement${pleinEcran ? ' ecran-chargement-plein-ecran' : ' ecran-chargement-local'}`}
      aria-label="Chargement en cours"
      role="status"
    >
      <div className="ecran-chargement-animation" aria-hidden="true">
        <div className="ecran-chargement-logo">
          <img src="/imageSite/LogoBookydouIconNoText.svg?v=2" alt="" />
          <span>Bookydou</span>
        </div>
        <div className="ecran-chargement-livre">
          <img src="/animations/Book.svg" alt="" />
        </div>
      </div>
    </Center>
  )

  return pleinEcran ? createPortal(contenu, document.body) : contenu
}

export default EcranChargement
