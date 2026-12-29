import { useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

const DISTANCE_DEBUT_PX = 10
const DISTANCE_VALIDATION_PX = 80
const DISTANCE_RETRAIT_PX = 160
const MARGE_MAXIMALE_PX = 40

// Glisser une ligne vers la droite la coche, vers la gauche la passe (elle reste ou redevient non cochée).
// Avec un retrait long, le glissement à gauche doit aller nettement plus loin, pour ne pas retirer un livre par erreur. Le défilement vertical de la page reste prioritaire.
export function useGlissementTome(estActif: boolean, estRetraitLong: boolean, onCocher: (cocher: boolean) => void) {
  const distanceGauche = estRetraitLong ? DISTANCE_RETRAIT_PX : DISTANCE_VALIDATION_PX
  const departRef = useRef<{ x: number, y: number } | null>(null)
  const distanceRef = useRef(0)
  const clicAIgnorerRef = useRef(false)

  const estAssezLoin = (distance: number) => distance >= DISTANCE_VALIDATION_PX || distance <= -distanceGauche

  function deplacer(element: HTMLElement, distance: number) {
    distanceRef.current = distance
    element.style.transform = distance === 0 ? '' : `translateX(${distance}px)`
    element.parentElement?.classList.toggle('serie-livres-glissement-passe', distance < 0)
    element.parentElement?.classList.toggle('serie-livres-glissement-pret', estAssezLoin(distance))
  }

  function terminer(event: PointerEvent<HTMLElement>, valider: boolean) {
    const distance = distanceRef.current
    const doitChanger = valider && estAssezLoin(distance)
    departRef.current = null
    event.currentTarget.classList.remove('serie-livres-tome-glisse')
    deplacer(event.currentTarget, 0)
    if (doitChanger) {
      onCocher(distance > 0)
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

      deplacer(
        event.currentTarget,
        Math.min(Math.max(distanceX, -distanceGauche - MARGE_MAXIMALE_PX), DISTANCE_VALIDATION_PX + MARGE_MAXIMALE_PX),
      )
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
