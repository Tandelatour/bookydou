import { useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

const DISTANCE_DEBUT_PX = 10
const DISTANCE_VALIDATION_PX = 80
const DISTANCE_MAXIMALE_PX = 120

// Glisser une ligne vers la gauche la coche, vers la droite la décoche. Le défilement vertical de la page reste prioritaire.
export function useGlissementTome(estActif: boolean, estCoche: boolean, onCocher: (cocher: boolean) => void) {
  const departRef = useRef<{ x: number, y: number } | null>(null)
  const distanceRef = useRef(0)
  const clicAIgnorerRef = useRef(false)

  function deplacer(element: HTMLElement, distance: number) {
    distanceRef.current = distance
    element.style.transform = distance === 0 ? '' : `translateX(${distance}px)`
    element.parentElement?.classList.toggle('serie-livres-glissement-pret', Math.abs(distance) >= DISTANCE_VALIDATION_PX)
  }

  function terminer(event: PointerEvent<HTMLElement>, valider: boolean) {
    const doitChanger = valider && Math.abs(distanceRef.current) >= DISTANCE_VALIDATION_PX
    departRef.current = null
    event.currentTarget.classList.remove('serie-livres-tome-glisse')
    deplacer(event.currentTarget, 0)
    if (doitChanger) {
      onCocher(!estCoche)
    }
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      clicAIgnorerRef.current = false
      departRef.current = estActif && event.pointerType === 'touch' && event.isPrimary
        ? { x: event.clientX, y: event.clientY }
        : null
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const depart = departRef.current
      if (!depart || !event.isPrimary) {
        return
      }

      const distanceX = event.clientX - depart.x
      if (!clicAIgnorerRef.current) {
        if (Math.abs(distanceX) < DISTANCE_DEBUT_PX || Math.abs(distanceX) <= Math.abs(event.clientY - depart.y)) {
          return
        }
        // À partir d'ici c'est un glissement : lever le doigt ne doit pas cocher la case.
        clicAIgnorerRef.current = true
        event.currentTarget.classList.add('serie-livres-tome-glisse')
        event.currentTarget.setPointerCapture(event.pointerId)
      }

      // Un seul sens est utile : vers la gauche pour cocher, vers la droite pour décocher.
      deplacer(event.currentTarget, estCoche
        ? Math.min(Math.max(distanceX, 0), DISTANCE_MAXIMALE_PX)
        : Math.max(Math.min(distanceX, 0), -DISTANCE_MAXIMALE_PX))
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => terminer(event, true),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => terminer(event, false),
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (clicAIgnorerRef.current) {
        clicAIgnorerRef.current = false
        event.preventDefault()
        event.stopPropagation()
      }
    },
  }
}
