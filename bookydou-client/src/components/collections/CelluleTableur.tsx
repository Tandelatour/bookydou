import { Table } from '@mantine/core'
import { type KeyboardEvent, useRef, useState } from 'react'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { ColonneTableur } from '../../modeles/tableauLivresCollection'
import { focaliserCellule } from '../../utils/navigationTableur'

type CelluleTableurProps = {
  livre: CollectionLivreDto
  colonne: ColonneTableur
  ligne: number
  indexColonne: number
  peutModifier: boolean
  onValider: (valeur: string) => void
  onOuvrirLivre: () => void
}

type Deplacement = { lignes: number, colonnes: number }

// Cellule façon tableur : Entrée, F2, double clic ou frappe directe pour modifier ; Entrée valide et descend.
function CelluleTableur({ livre, colonne, ligne, indexColonne, peutModifier, onValider, onOuvrirLivre }: CelluleTableurProps) {
  const celluleRef = useRef<HTMLTableCellElement>(null)
  const editionActive = useRef(false)
  const [valeurEdition, setValeurEdition] = useState<string | null>(null)
  const champ = colonne.champEditable
  const editable = peutModifier && champ !== undefined
  const valeurInitiale = champ ? String(livre[champ] ?? '') : ''

  function demarrerEdition(valeurDepart = valeurInitiale) {
    if (!editable) {
      return
    }

    editionActive.current = true
    setValeurEdition(valeurDepart)
  }

  function terminerEdition(enregistrer: boolean, deplacement: Deplacement = { lignes: 0, colonnes: 0 }) {
    if (!editionActive.current || valeurEdition === null) {
      return
    }

    editionActive.current = false
    setValeurEdition(null)

    if (enregistrer && valeurEdition.trim() !== valeurInitiale.trim()) {
      onValider(valeurEdition)
    }

    const table = celluleRef.current?.closest('table')
    requestAnimationFrame(() => focaliserCellule(table, ligne + deplacement.lignes, indexColonne + deplacement.colonnes))
  }

  function gererToucheCellule(evenement: KeyboardEvent<HTMLTableCellElement>) {
    if (evenement.target !== evenement.currentTarget) {
      return
    }

    if (evenement.key === 'Enter' || evenement.key === 'F2') {
      evenement.preventDefault()
      if (editable) {
        demarrerEdition()
      }
      else {
        onOuvrirLivre()
      }
      return
    }

    const estCaractere = evenement.key.length === 1 && !evenement.ctrlKey && !evenement.metaKey && !evenement.altKey
    if (estCaractere && editable) {
      evenement.preventDefault()
      demarrerEdition(evenement.key)
    }
  }

  function gererToucheSaisie(evenement: KeyboardEvent<HTMLInputElement>) {
    if (evenement.key === 'Enter') {
      evenement.preventDefault()
      terminerEdition(true, { lignes: evenement.shiftKey ? -1 : 1, colonnes: 0 })
    }
    if (evenement.key === 'Tab') {
      evenement.preventDefault()
      terminerEdition(true, { lignes: 0, colonnes: evenement.shiftKey ? -1 : 1 })
    }
    if (evenement.key === 'Escape') {
      evenement.preventDefault()
      evenement.stopPropagation()
      terminerEdition(false)
    }
  }

  return (
    <Table.Td
      ref={celluleRef}
      className={`tableur-cellule${valeurEdition !== null ? ' tableur-cellule-edition' : ''}${editable ? ' tableur-cellule-editable' : ''}`}
      ta={colonne.alignement}
      tabIndex={ligne === 0 && indexColonne === 0 ? 0 : -1}
      data-ligne={ligne}
      data-colonne={indexColonne}
      onKeyDown={gererToucheCellule}
      onDoubleClick={() => (editable ? demarrerEdition() : onOuvrirLivre())}
    >
      {valeurEdition !== null ? (
        <input
          className="tableur-saisie"
          autoFocus
          value={valeurEdition}
          onChange={(evenement) => setValeurEdition(evenement.currentTarget.value)}
          onKeyDown={gererToucheSaisie}
          onBlur={() => terminerEdition(true)}
          aria-label={colonne.libelle}
        />
      ) : (
        <div className="tableur-contenu">{colonne.rendu(livre)}</div>
      )}
    </Table.Td>
  )
}

export default CelluleTableur
