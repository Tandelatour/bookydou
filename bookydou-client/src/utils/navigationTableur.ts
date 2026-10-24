import type { KeyboardEvent } from 'react'

const deplacementsFleches: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

export function focaliserCellule(table: Element | null | undefined, ligne: number, colonne: number) {
  table?.querySelector<HTMLElement>(`[data-ligne="${ligne}"][data-colonne="${colonne}"]`)?.focus()
}

// Déplace la cellule active avec les flèches, comme dans un tableur.
export function gererFlechesTableur(evenement: KeyboardEvent<HTMLTableElement>) {
  const cible = evenement.target as HTMLElement
  const deplacement = deplacementsFleches[evenement.key]

  if (!deplacement || cible.dataset.ligne === undefined) {
    return
  }

  evenement.preventDefault()
  focaliserCellule(
    evenement.currentTarget,
    Number(cible.dataset.ligne) + deplacement[0],
    Number(cible.dataset.colonne) + deplacement[1],
  )
}
