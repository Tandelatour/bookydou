import { type PointerEvent, useEffect, useRef } from 'react'

const DUREE_APPUI_LONG_MS = 450
const MOUVEMENT_MAXIMAL_PX = 10

// Distingue un appui long d'un appui simple ou d'un défilement. Le clic qui suit un appui long est ignoré.
export function useAppuiLong<T>(onAppuiLong: (element: T) => void) {
  const minuteur = useRef<number | undefined>(undefined)
  const depart = useRef({ x: 0, y: 0 })
  const appuiLongReconnu = useRef(false)

  const annuler = () => window.clearTimeout(minuteur.current)
  useEffect(() => () => window.clearTimeout(minuteur.current), [])

  return (element: T, onAppui: () => void) => ({
    onPointerDown: (evenement: PointerEvent) => {
      annuler()
      appuiLongReconnu.current = false
      if (evenement.button !== 0) return
      depart.current = { x: evenement.clientX, y: evenement.clientY }
      minuteur.current = window.setTimeout(() => {
        appuiLongReconnu.current = true
        navigator.vibrate?.(12)
        onAppuiLong(element)
      }, DUREE_APPUI_LONG_MS)
    },
    onPointerMove: (evenement: PointerEvent) => {
      const { x, y } = depart.current
      if (Math.hypot(evenement.clientX - x, evenement.clientY - y) > MOUVEMENT_MAXIMAL_PX) annuler()
    },
    onPointerUp: annuler,
    onPointerCancel: annuler,
    onPointerLeave: annuler,
    // Sur Android, l'appui long ouvre sinon le menu du navigateur.
    onContextMenu: (evenement: { preventDefault: () => void }) => evenement.preventDefault(),
    onClick: () => {
      if (appuiLongReconnu.current) {
        appuiLongReconnu.current = false
        return
      }
      onAppui()
    },
  })
}
