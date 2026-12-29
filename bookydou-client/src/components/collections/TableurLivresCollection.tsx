import { ActionIcon, Checkbox, Menu, Table } from '@mantine/core'
import { MoreHorizontal } from 'lucide-react'
import { type ReactNode, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { ChampEditable, ColonneTableur, TailleTypographieTableau, TriTableau } from '../../modeles/tableauLivresCollection'
import { calculerLargeurMinimaleTableau, obtenirLargeurColonne, type LargeursColonnes } from '../../hooks/useLargeursColonnesTableur'
import { gererFlechesTableur } from '../../utils/navigationTableur'
import '../../styles/tableur-livres.css'
import CelluleTableur from './CelluleTableur'
import EnteteColonneTableur from './EnteteColonneTableur'

type TableurLivresCollectionProps = {
  livres: CollectionLivreDto[]
  colonnes: ColonneTableur[]
  tri: TriTableau
  idsSelectionnes: ReadonlySet<number>
  tailleTypographie: TailleTypographieTableau
  largeurs: LargeursColonnes
  peutModifier: boolean
  estAffichageMobile: boolean
  onTriChange: (tri: TriTableau) => void
  onRedimensionnerColonne: (cle: string, largeur: number) => void
  onReinitialiserLargeurColonne: (cle: string) => void
  onSelectionChange: (ids: Set<number>) => void
  onModifierCellule: (livre: CollectionLivreDto, champ: ChampEditable, valeur: string) => void
  onOuvrirLivre: (livre: CollectionLivreDto) => void
  onMenuContextuel: (livre: CollectionLivreDto, x: number, y: number) => void
  rendreActionsLivre: (livre: CollectionLivreDto) => ReactNode
}

function TableurLivresCollection({
  livres,
  colonnes,
  tri,
  idsSelectionnes,
  tailleTypographie,
  largeurs,
  peutModifier,
  estAffichageMobile,
  onTriChange,
  onRedimensionnerColonne,
  onReinitialiserLargeurColonne,
  onSelectionChange,
  onModifierCellule,
  onOuvrirLivre,
  onMenuContextuel,
  rendreActionsLivre,
}: TableurLivresCollectionProps) {
  const { t } = useTranslation()
  const derniereLigneCochee = useRef<number | null>(null)
  const nombreSelectionnes = livres.filter((livre) => idsSelectionnes.has(livre.livreId)).length
  const toutSelectionne = livres.length > 0 && nombreSelectionnes === livres.length
  const largeurColonneOutil = estAffichageMobile ? '2.5rem' : '2.75rem'
  const largeursAppliquees = estAffichageMobile ? {} : largeurs
  const couvertureAjustee = largeursAppliquees.imageUrl !== undefined

  // Maj + clic coche toute la plage depuis la dernière case cochée.
  function cocherLivre(index: number, coche: boolean, avecMaj: boolean) {
    const debut = avecMaj && derniereLigneCochee.current !== null ? Math.min(derniereLigneCochee.current, index) : index
    const fin = avecMaj && derniereLigneCochee.current !== null ? Math.max(derniereLigneCochee.current, index) : index
    const ids = new Set(idsSelectionnes)

    for (const livre of livres.slice(debut, fin + 1)) {
      if (coche) {
        ids.add(livre.livreId)
      }
      else {
        ids.delete(livre.livreId)
      }
    }

    derniereLigneCochee.current = index
    onSelectionChange(ids)
  }

  return (
    <Table.ScrollContainer minWidth={estAffichageMobile ? 0 : 900} type="native" className="tableur-livres-conteneur">
      <Table
        className={`tableur-livres tableur-livres-texte-${tailleTypographie}${couvertureAjustee ? ' tableur-couverture-ajustee' : ''}`}
        style={estAffichageMobile ? undefined : { minWidth: calculerLargeurMinimaleTableau(colonnes, largeursAppliquees, largeurColonneOutil) }}
        stickyHeader={!estAffichageMobile}
        layout="fixed"
        withColumnBorders={!estAffichageMobile}
        highlightOnHover
        tabularNums
        aria-label={t('collectionDetail.tableLabel')}
        onKeyDown={gererFlechesTableur}
      >
        <colgroup>
          <col style={{ width: largeurColonneOutil }} />
          {colonnes.map((colonne) => <col key={colonne.cle} style={{ width: obtenirLargeurColonne(colonne, largeursAppliquees) }} />)}
          <col style={{ width: largeurColonneOutil }} />
        </colgroup>
        <Table.Thead>
          <Table.Tr>
            <Table.Th className="tableur-colonne-selection">
              <Checkbox
                size="xs"
                color="forest"
                aria-label={t('collectionDetail.selectVisible')}
                checked={toutSelectionne}
                indeterminate={nombreSelectionnes > 0 && !toutSelectionne}
                onChange={() => onSelectionChange(toutSelectionne ? new Set() : new Set(livres.map((livre) => livre.livreId)))}
              />
            </Table.Th>
            {colonnes.map((colonne) => (
              <EnteteColonneTableur
                key={colonne.cle}
                colonne={colonne}
                tri={tri}
                redimensionnable={!estAffichageMobile}
                onTriChange={onTriChange}
                onRedimensionner={(largeur) => onRedimensionnerColonne(colonne.cle, largeur)}
                onReinitialiserLargeur={() => onReinitialiserLargeurColonne(colonne.cle)}
              />
            ))}
            <Table.Th><span className="visually-hidden">{t('collectionDetail.actions')}</span></Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {livres.length === 0 ? (
            <Table.Tr>
              <Table.Td colSpan={colonnes.length + 2} className="tableur-livres-vide">{t('collectionDetail.noTableResults')}</Table.Td>
            </Table.Tr>
          ) : livres.map((livre, ligne) => {
            const selectionne = idsSelectionnes.has(livre.livreId)
            return (
              <Table.Tr
                key={livre.livreId}
                className={selectionne ? 'tableur-ligne-selectionnee' : undefined}
                onContextMenu={(evenement) => {
                  evenement.preventDefault()
                  onMenuContextuel(livre, evenement.clientX, evenement.clientY)
                }}
              >
                <Table.Td
                  className="tableur-colonne-selection"
                  onClick={(evenement) => {
                    // Toute la cellule coche le livre : la case seule est trop petite pour le doigt.
                    if (!(evenement.target instanceof HTMLInputElement)) cocherLivre(ligne, !selectionne, evenement.shiftKey)
                  }}
                >
                  <Checkbox
                    size="xs"
                    color="forest"
                    aria-label={t('collectionDetail.selectBook', { titre: livre.titre })}
                    checked={selectionne}
                    onChange={(evenement) => {
                      const avecMaj = (evenement.nativeEvent as MouseEvent).shiftKey
                      cocherLivre(ligne, evenement.currentTarget.checked, avecMaj)
                    }}
                  />
                </Table.Td>
                {colonnes.map((colonne, indexColonne) => (
                  <CelluleTableur
                    key={colonne.cle}
                    livre={livre}
                    colonne={colonne}
                    ligne={ligne}
                    indexColonne={indexColonne}
                    peutModifier={!estAffichageMobile && (colonne.champEditable === 'note' || (peutModifier && livre.peutModifier !== false))}
                    onValider={(valeur) => colonne.champEditable && onModifierCellule(livre, colonne.champEditable, valeur)}
                    onOuvrirLivre={() => onOuvrirLivre(livre)}
                  />
                ))}
                <Table.Td className="tableur-colonne-actions">
                  <Menu withinPortal position="bottom-end" shadow="md">
                    <Menu.Target>
                      <ActionIcon size={estAffichageMobile ? 40 : 'sm'} variant="subtle" color="gray" aria-label={t('collectionDetail.rowActions')}>
                        <MoreHorizontal size={16} aria-hidden="true" />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>{rendreActionsLivre(livre)}</Menu.Dropdown>
                  </Menu>
                </Table.Td>
              </Table.Tr>
            )
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  )
}

export default TableurLivresCollection
