import { Table, UnstyledButton } from '@mantine/core'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { ColonneTableur, TriTableau } from '../../modeles/tableauLivresCollection'

type EnteteColonneTableurProps = {
  colonne: ColonneTableur
  tri: TriTableau
  redimensionnable: boolean
  onTriChange: (tri: TriTableau) => void
  onRedimensionner: (largeur: number) => void
  onReinitialiserLargeur: () => void
}

const largeurMinimaleColonne = 40

function EnteteColonneTableur({ colonne, tri, redimensionnable, onTriChange, onRedimensionner, onReinitialiserLargeur }: EnteteColonneTableurProps) {
  const { t } = useTranslation()
  const estTriee = tri.columnAccessor === colonne.cle
  const IconeTri = !estTriee ? ArrowUpDown : tri.direction === 'asc' ? ArrowUp : ArrowDown
  const libelle = colonne.libelleMasque ? <span className="visually-hidden">{colonne.libelle}</span> : colonne.libelle

  // Glisser le bord droit de l'en-tête élargit ou rétrécit la colonne.
  function demarrerRedimensionnement(evenement: PointerEvent<HTMLSpanElement>) {
    const enTete = evenement.currentTarget.closest('th')
    if (!enTete) {
      return
    }

    evenement.preventDefault()
    const positionDepart = evenement.clientX
    const largeurDepart = enTete.getBoundingClientRect().width

    function suivrePointeur(deplacement: globalThis.PointerEvent) {
      onRedimensionner(Math.max(largeurMinimaleColonne, largeurDepart + deplacement.clientX - positionDepart))
    }

    function arreterRedimensionnement() {
      document.body.classList.remove('tableur-redimensionnement-actif')
      window.removeEventListener('pointermove', suivrePointeur)
      window.removeEventListener('pointerup', arreterRedimensionnement)
    }

    document.body.classList.add('tableur-redimensionnement-actif')
    window.addEventListener('pointermove', suivrePointeur)
    window.addEventListener('pointerup', arreterRedimensionnement)
  }

  const poignee = redimensionnable ? (
    <span
      className="tableur-poignee-redimensionnement"
      title={t('collectionDetail.resizeColumn')}
      aria-hidden="true"
      onPointerDown={demarrerRedimensionnement}
      onClick={(evenement) => evenement.stopPropagation()}
      onDoubleClick={onReinitialiserLargeur}
    />
  ) : null

  if (!colonne.triable) {
    return <Table.Th ta={colonne.alignement} className="tableur-entete">{libelle}{poignee}</Table.Th>
  }

  return (
    <Table.Th className="tableur-entete" aria-sort={estTriee ? (tri.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <UnstyledButton
        className={`tableur-entete-tri${estTriee ? ' tableur-entete-tri-actif' : ''}`}
        data-alignement={colonne.alignement ?? 'left'}
        onClick={() => onTriChange({
          columnAccessor: colonne.cle,
          direction: estTriee && tri.direction === 'asc' ? 'desc' : 'asc',
        })}
      >
        <span className="tableur-entete-libelle">{libelle}</span>
        <IconeTri size={13} aria-hidden="true" className="tableur-entete-icone" />
      </UnstyledButton>
      {poignee}
    </Table.Th>
  )
}

export default EnteteColonneTableur
