import { useEffect, useState } from 'react'

// L'en-tête reste visible en haut de page, puis se masque quand on descend
// et réapparaît dès qu'on remonte.
const POSITION_MINIMALE_MASQUAGE_PX = 72
const MOUVEMENT_MINIMAL_PX = 8

export function useMasquageEnteteDefilement(actif: boolean): boolean {
  const [masque, setMasque] = useState(false)

  useEffect(() => {
    if (!actif) {
      setMasque(false)
      return
    }

    let dernierePosition = window.scrollY
    let demandeImage = 0

    const mettreAJour = () => {
      demandeImage = 0
      const position = window.scrollY
      const ecart = position - dernierePosition

      if (position < POSITION_MINIMALE_MASQUAGE_PX) {
        setMasque(false)
        dernierePosition = position
        return
      }
      if (Math.abs(ecart) < MOUVEMENT_MINIMAL_PX) return

      setMasque(ecart > 0)
      dernierePosition = position
    }

    const surDefilement = () => {
      if (!demandeImage) demandeImage = window.requestAnimationFrame(mettreAJour)
    }

    window.addEventListener('scroll', surDefilement, { passive: true })
    return () => {
      window.removeEventListener('scroll', surDefilement)
      window.cancelAnimationFrame(demandeImage)
    }
  }, [actif])

  return masque
}
