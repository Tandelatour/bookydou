/* oxlint-disable react-hooks/exhaustive-deps */
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  MultiSelect,
  NumberInput,
  Popover,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { useHotkeys, useMediaQuery } from '@mantine/hooks'
import {
  ALargeSmall,
  BookOpen,
  Check,
  ChevronDown,
  Circle,
  Columns3,
  Download,
  Eraser,
  Filter,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import { DataTable, useDataTableColumns } from 'mantine-datatable'
import type { DataTableColumn, DataTableSortStatus } from 'mantine-datatable'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionDto, CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { ModifierLivreDto } from '../../dto/livres/LivreDto'
import { extraireAnneePublication } from '../../utils/livres'
import { useEtatLocal } from '../../hooks/useEtatLocal'

type ListeLivresCollectionProps = {
  collectionId: number
  collections: CollectionDto[]
  livres: CollectionLivreDto[]
  onAjouterLivresACollection: (collectionIdCible: number, livreIds: number[]) => Promise<void>
  onLectureMasseChange: (livreIds: number[], lu: boolean) => Promise<void>
  onLivreModifier: (livreId: number, donnees: ModifierLivreDto) => Promise<void>
  onRetirerLivres: (livreIds: number[]) => Promise<void>
  peutModifier?: boolean
  afficherTableau?: boolean
  onLivresFiltresChange?: (livres: CollectionLivreDto[]) => void
  onTailleTypographieChange?: (taille: TailleTypographieTableau) => void
  choixAffichageMenu?: ReactNode
}

type ChampEditable = 'titre' | 'auteurTexte' | 'editeur' | 'editionNom' | 'tome' | 'datePublication' | 'note'

type FiltresTableau = {
  auteurs: string[]
  editions: string[]
  editeurs: string[]
  genres: string[]
  tomes: string[]
  lecture: string | null
  noteMax: number | null
  noteMin: number | null
  anneeMax: number | null
  anneeMin: number | null
}

type CelluleEnEdition = {
  champ: ChampEditable
  livreId: number
}

type ActionLivre = {
  cle: string
  color?: string
  icone: ReactNode
  libelle: string
  onClick: () => void
}

type TailleTypographieTableau = 'normale' | 'grande'

const clePreferencesTableau = 'bookydou-bibliotheque-tableau'
const champsEditables: ChampEditable[] = ['titre', 'auteurTexte', 'editeur', 'editionNom', 'tome', 'datePublication', 'note']
const filtresInitiaux: FiltresTableau = {
  auteurs: [],
  editions: [],
  editeurs: [],
  genres: [],
  tomes: [],
  lecture: null,
  noteMax: null,
  noteMin: null,
  anneeMax: null,
  anneeMin: null,
}

function ListeLivresCollection({
  collectionId,
  collections,
  livres,
  onAjouterLivresACollection,
  onLectureMasseChange,
  onLivreModifier,
  onRetirerLivres,
  peutModifier = true,
  afficherTableau = true,
  onLivresFiltresChange,
  onTailleTypographieChange,
  choixAffichageMenu,
}: ListeLivresCollectionProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const estAffichageMobile = useMediaQuery('(max-width: 48rem)')
  const rechercheRef = useRef<HTMLInputElement>(null)
  const [recherche, setRecherche] = useEtatLocal(`${clePreferencesTableau}-recherche-${collectionId}`, '')
  const [filtresBruts, setFiltres] = useEtatLocal<FiltresTableau>(`${clePreferencesTableau}-filtres-${collectionId}`, filtresInitiaux)
  const [tri, setTri] = useEtatLocal<DataTableSortStatus<CollectionLivreDto>>(
    `${clePreferencesTableau}-tri-${collectionId}`,
    { columnAccessor: 'titre', direction: 'asc' },
  )
  const [tailleTypographie, setTailleTypographie] = useEtatLocal<TailleTypographieTableau>(
    `${clePreferencesTableau}-taille-typographie`,
    'normale',
  )
  const [livresSelectionnes, setLivresSelectionnes] = useState<CollectionLivreDto[]>([])
  const [celluleEnEdition, setCelluleEnEdition] = useState<CelluleEnEdition | null>(null)
  const [valeurEdition, setValeurEdition] = useState('')
  const [actionEnCours, setActionEnCours] = useState<string | null>(null)
  const [modalAjoutOuverte, setModalAjoutOuverte] = useState(false)
  const [collectionDestinationId, setCollectionDestinationId] = useState<string | null>(null)
  const [menuContextuel, setMenuContextuel] = useState<{ livre: CollectionLivreDto, x: number, y: number } | null>(null)

  useHotkeys([
    ['mod+K', () => rechercheRef.current?.focus()],
    ['mod+F', () => rechercheRef.current?.focus()],
    ['/', () => rechercheRef.current?.focus()],
    ['Escape', () => {
      setCelluleEnEdition(null)
      setMenuContextuel(null)
    }],
  ])

  const filtres = useMemo(() => normaliserFiltresTableau(filtresBruts), [filtresBruts])
  const options = useMemo(() => construireOptions(livres), [livres])
  const livresFiltres = useMemo(() => filtrerLivres(livres, recherche, filtres), [filtres, livres, recherche])
  const livresTries = useMemo(() => trierLivres(livresFiltres, tri), [livresFiltres, tri])

  useEffect(() => {
    onLivresFiltresChange?.(livresTries)
  }, [livresTries, onLivresFiltresChange])

  useEffect(() => {
    onTailleTypographieChange?.(tailleTypographie)
  }, [onTailleTypographieChange, tailleTypographie])

  const livreIdsSelectionnes = livresSelectionnes.map((livre) => livre.livreId)
  const livresSontFiltres = livresTries.length !== livres.length
  const filtresActifs = aDesFiltresActifs(filtres)
  const selectedIds = new Set(livreIdsSelectionnes)
  const hauteurLigne = estAffichageMobile
    ? (tailleTypographie === 'grande' ? 52 : 48)
    : (tailleTypographie === 'grande' ? 54 : 46)

  // Les colonnes restent memoisees pour preserver l'ordre, le masquage et les largeurs de Mantine DataTable.
  const colonnes = useMemo<DataTableColumn<CollectionLivreDto>[]>(() => [
    {
      accessor: 'imageUrl',
      title: t('collectionDetail.cover'),
      width: 54,
      draggable: true,
      resizable: true,
      toggleable: true,
      render: (livre) => <MicroCouvertureLivre imageUrl={livre.imageUrl} titre={livre.titre} />,
    },
    creerColonneEditable('titre', t('books.fields.titre'), 260, 'left'),
    creerColonneEditable('auteurTexte', t('books.fields.auteurTexte'), 220, 'left'),
    creerColonneEditable('editeur', t('books.fields.editeur'), 180, 'left'),
    creerColonneEditable('editionNom', t('books.fields.editionNom'), 170, 'left'),
    creerColonneEditable('tome', t('books.fields.tome'), 150, 'left'),
    {
      accessor: 'datePublication',
      title: t('collectionDetail.publicationYear'),
      width: 120,
      draggable: true,
      resizable: true,
      sortable: true,
      textAlign: 'center',
      toggleable: true,
      render: (livre) => rendreCelluleEditable(livre, 'datePublication', extraireAnneePublication(livre.datePublication) || valeurVide()),
    },
    {
      accessor: 'lu',
      title: t('collectionDetail.readStatus'),
      width: 132,
      draggable: true,
      resizable: true,
      sortable: true,
      textAlign: 'center',
      toggleable: true,
      render: (livre) => (
        <Menu withinPortal position="bottom-start" shadow="md">
          <Menu.Target>
            <Button
              className="collection-tableau-statut-lecture"
              color={livre.lu ? 'forest' : 'gray'}
              leftSection={livre.lu ? <Check size={13} aria-hidden="true" /> : <Circle size={12} aria-hidden="true" />}
              rightSection={<ChevronDown size={12} aria-hidden="true" />}
              radius="sm"
              size="xs"
              variant="subtle"
              disabled={!peutModifier}
            >
              {livre.lu ? t('collectionDetail.read') : t('collectionDetail.unread')}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item
              leftSection={<Circle size={13} aria-hidden="true" />}
              onClick={() => {
                void executerAction('lecture', async () => {
                  await onLectureMasseChange([livre.livreId], false)
                })
              }}
            >
              {t('collectionDetail.unread')}
            </Menu.Item>
            <Menu.Item
              leftSection={<Check size={13} aria-hidden="true" />}
              onClick={() => {
                void executerAction('lecture', async () => {
                  await onLectureMasseChange([livre.livreId], true)
                })
              }}
            >
              {t('collectionDetail.read')}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      ),
    },
    {
      accessor: 'isbn',
      title: t('books.fields.isbn'),
      width: 150,
      draggable: true,
      resizable: true,
      sortable: true,
      toggleable: true,
      defaultToggle: false,
      ellipsis: true,
      render: (livre) => livre.isbn || valeurVide(),
    },
    {
      accessor: 'note',
      title: t('books.fields.note'),
      width: 98,
      draggable: true,
      resizable: true,
      sortable: true,
      textAlign: 'center',
      toggleable: true,
      defaultToggle: false,
      render: (livre) => rendreCelluleEditable(livre, 'note', livre.note === null ? valeurVide() : String(livre.note)),
    },
    {
      accessor: 'genres',
      title: t('collectionDetail.genres'),
      width: 180,
      draggable: true,
      resizable: true,
      toggleable: true,
      defaultToggle: false,
      ellipsis: true,
      render: (livre) => livre.genres.length > 0 ? livre.genres.join(', ') : valeurVide(),
    },
    {
      accessor: 'dateAjoutCollection',
      title: t('collectionDetail.addedAt'),
      width: 142,
      draggable: true,
      resizable: true,
      sortable: true,
      toggleable: true,
      defaultToggle: false,
      render: (livre) => formaterDateCourte(livre.dateAjoutCollection),
    },
    {
      accessor: 'actions',
      title: '',
      width: 64,
      pinned: 'right',
      textAlign: 'center',
      render: (livre) => (
        <Menu withinPortal position="bottom-end" shadow="md">
          <Menu.Target>
            <ActionIcon variant="subtle" color="forest" aria-label={t('collectionDetail.rowActions')}>
              <MoreHorizontal size={16} aria-hidden="true" />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {rendreActionsLivre(livre)}
          </Menu.Dropdown>
        </Menu>
      ),
    },
  ], [celluleEnEdition, t, valeurEdition])

  const {
    columnsToggle,
    effectiveColumns,
    resetColumnsOrder,
    resetColumnsToggle,
    resetColumnsWidth,
    setColumnsToggle,
    tableWidth,
  } = useDataTableColumns<CollectionLivreDto>({
    key: `${clePreferencesTableau}-colonnes-${collectionId}`,
    columns: colonnes,
  })

  // Sur téléphone, le tableur conserve uniquement les informations utiles à la lecture rapide.
  // Les autres champs restent accessibles depuis le menu « Colonnes » et l'édition du livre.
  const colonnesAffichees = useMemo(() => {
    if (!estAffichageMobile) {
      return effectiveColumns
    }

    return effectiveColumns
      .filter((colonne) => ['imageUrl', 'titre', 'actions'].includes(String(colonne.accessor)))
      .map((colonne) => ({
        ...colonne,
        pinned: undefined,
        width: colonne.accessor === 'imageUrl' ? 48 : colonne.accessor === 'titre' ? 190 : 52,
      }))
  }, [effectiveColumns, estAffichageMobile])

  function creerColonneEditable(
    champ: ChampEditable,
    titre: string,
    largeur: number,
    alignement: 'left' | 'center' | 'right',
  ): DataTableColumn<CollectionLivreDto> {
    return {
      accessor: champ,
      title: titre,
      width: largeur,
      draggable: true,
      resizable: true,
      sortable: true,
      textAlign: alignement,
      toggleable: true,
      ellipsis: true,
      render: (livre) => rendreCelluleEditable(livre, champ, valeurLivre(livre, champ)),
    }
  }

  function rendreCelluleEditable(livre: CollectionLivreDto, champ: ChampEditable, valeurAffichee: string) {
    const estEnEdition = celluleEnEdition?.livreId === livre.livreId && celluleEnEdition.champ === champ

    if (!peutModifier) {
      return <Text component="span">{valeurAffichee}</Text>
    }

    if (estEnEdition) {
      return (
        <TextInput
          autoFocus
          value={valeurEdition}
          onBlur={() => {
            void validerEdition(livre, champ)
          }}
          onChange={(event) => {
            setValeurEdition(event.currentTarget.value)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void validerEdition(livre, champ)
            }
            if (event.key === 'Tab') {
              event.preventDefault()
              void validerEdition(livre, champ, event.shiftKey ? 'precedent' : 'suivant')
            }
          }}
          radius="sm"
          size="xs"
        />
      )
    }

    return (
      <button
        type="button"
        className={`collection-tableau-cellule-editable collection-tableau-cellule-${champ}`}
        onDoubleClick={() => demarrerEdition(livre, champ)}
      >
        {valeurAffichee}
      </button>
    )
  }

  function construireActionsLivre(livre: CollectionLivreDto): ActionLivre[] {
    const actions: ActionLivre[] = [{
        cle: 'ouvrir',
        icone: <BookOpen size={14} aria-hidden="true" />,
        libelle: t('collectionDetail.openBook'),
        onClick: () => ouvrirLivre(livre),
      }, ...(peutModifier ? [{
        cle: 'modifier',
        icone: <Pencil size={14} aria-hidden="true" />,
        libelle: t('collectionDetail.editBook'),
        onClick: () => modifierLivre(livre),
      }] : []), ...(peutModifier ? [{
        cle: 'lecture',
        icone: <Check size={14} aria-hidden="true" />,
        libelle: livre.lu ? t('collectionDetail.markUnread') : t('collectionDetail.markRead'),
        onClick: () => {
          void executerAction('lecture', async () => {
            await onLectureMasseChange([livre.livreId], !livre.lu)
          })
        },
      }, {
        cle: 'retirer',
        color: 'red',
        icone: <Trash2 size={14} aria-hidden="true" />,
        libelle: t('collectionDetail.removeFromCollection'),
        onClick: () => {
          void retirerSelection([livre.livreId])
        },
      }] : [])]
    return actions
  }

  function rendreActionsLivre(livre: CollectionLivreDto, onActionTerminee?: () => void) {
    return construireActionsLivre(livre).map((action) => (
      <Menu.Item
        key={`${livre.livreId}-${action.cle}`}
        color={action.color}
        leftSection={action.icone}
        onClick={() => {
          action.onClick()
          onActionTerminee?.()
        }}
      >
        {action.libelle}
      </Menu.Item>
    ))
  }

  function demarrerEdition(livre: CollectionLivreDto, champ: ChampEditable) {
    setCelluleEnEdition({ livreId: livre.livreId, champ })
    setValeurEdition(valeurBruteLivre(livre, champ))
  }

  async function validerEdition(livre: CollectionLivreDto, champ: ChampEditable, deplacement?: 'precedent' | 'suivant') {
    const donnees = construireModificationLivre(livre, champ, valeurEdition)
    setCelluleEnEdition(null)
    await executerAction('edition', async () => {
      await onLivreModifier(livre.livreId, donnees)
    })

    if (deplacement) {
      const prochaineCellule = trouverCelluleSuivante(livre, champ, deplacement)
      if (prochaineCellule) {
        demarrerEdition(prochaineCellule.livre, prochaineCellule.champ)
      }
    }
  }

  function trouverCelluleSuivante(livre: CollectionLivreDto, champ: ChampEditable, deplacement: 'precedent' | 'suivant') {
    const indexChamp = champsEditables.indexOf(champ)
    const indexLivre = livresTries.findIndex((element) => element.livreId === livre.livreId)
    const decalage = deplacement === 'suivant' ? 1 : -1
    let prochainIndexChamp = indexChamp + decalage
    let prochainIndexLivre = indexLivre

    if (prochainIndexChamp >= champsEditables.length) {
      prochainIndexChamp = 0
      prochainIndexLivre += 1
    }

    if (prochainIndexChamp < 0) {
      prochainIndexChamp = champsEditables.length - 1
      prochainIndexLivre -= 1
    }

    const prochainLivre = livresTries[prochainIndexLivre]
    return prochainLivre ? { livre: prochainLivre, champ: champsEditables[prochainIndexChamp] } : null
  }

  async function executerAction(nomAction: string, action: () => Promise<void>) {
    setActionEnCours(nomAction)
    try {
      await action()
      setLivresSelectionnes([])
    }
    finally {
      setActionEnCours(null)
    }
  }

  async function retirerSelection(livreIds: number[]) {
    const confirmation = window.confirm(t('collectionDetail.removeConfirm', { count: livreIds.length }))

    if (!confirmation) {
      return
    }

    await executerAction('retrait', async () => {
      await onRetirerLivres(livreIds)
    })
  }

  async function ajouterSelectionACollection() {
    if (!collectionDestinationId) {
      return
    }

    await executerAction('ajout-collection', async () => {
      await onAjouterLivresACollection(Number(collectionDestinationId), livresSelectionnes.map((livre) => livre.livreId))
      setModalAjoutOuverte(false)
      setCollectionDestinationId(null)
    })
  }

  function ouvrirLivre(livre: CollectionLivreDto) {
    void navigate(`/livres/${livre.livreId}?collectionId=${collectionId}`)
  }

  function modifierLivre(livre: CollectionLivreDto) {
    void navigate(`/livres/${livre.livreId}/modifier?collectionId=${collectionId}`)
  }

  function modifierSelection() {
    const premierLivre = livresSelectionnes[0]

    if (premierLivre) {
      modifierLivre(premierLivre)
    }
  }

  function ouvrirSelectionAjoutCollection() {
    setModalAjoutOuverte(true)
  }

  function marquerSelectionComme(lu: boolean) {
    if (livreIdsSelectionnes.length === 0) {
      return
    }

    void executerAction('lecture', async () => {
      await onLectureMasseChange(livreIdsSelectionnes, lu)
    })
  }

  function retirerLivresSelectionnes() {
    if (livreIdsSelectionnes.length === 0) {
      return
    }

    void retirerSelection(livreIdsSelectionnes)
  }

  function exporterCsv() {
    const lignes = livresTries.map((livre) => ({
      [t('books.fields.titre')]: livre.titre,
      [t('books.fields.auteurTexte')]: livre.auteurTexte,
      [t('books.fields.editeur')]: livre.editeur ?? '',
      [t('books.fields.editionNom')]: livre.editionNom ?? '',
      [t('books.fields.tome')]: livre.tome ?? '',
      [t('collectionDetail.publicationYear')]: extraireAnneePublication(livre.datePublication) ?? '',
      [t('collectionDetail.readStatus')]: livre.lu ? t('collectionDetail.read') : t('collectionDetail.unread'),
      [t('books.fields.isbn')]: livre.isbn,
      [t('books.fields.note')]: livre.note ?? '',
      [t('collectionDetail.addedAt')]: formaterDateCourte(livre.dateAjoutCollection),
    }))
    const csv = convertirEnCsv(lignes)
    const lien = document.createElement('a')
    lien.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    lien.download = `bookydou-collection-${collectionId}.csv`
    lien.click()
    URL.revokeObjectURL(lien.href)
  }

  function reinitialiserAffichage() {
    setRecherche('')
    setFiltres(filtresInitiaux)
    setTri({ columnAccessor: 'titre', direction: 'asc' })
    setTailleTypographie('normale')
    resetColumnsOrder()
    resetColumnsToggle()
    resetColumnsWidth()
  }

  const collectionOptions = collections
    .filter((collection) => collection.collectionId !== collectionId)
    .map((collection) => ({ value: String(collection.collectionId), label: collection.nom }))

  return (
    <Stack gap="xs" className="collection-tableau-zone">
      <div className="collection-tableau-toolbar">
        <Group gap="xs" align="flex-start" className="collection-tableau-outils">
          <TextInput
            ref={rechercheRef}
            className="collection-tableau-recherche"
            leftSection={<Search size={16} aria-hidden="true" />}
            placeholder={t('collectionDetail.searchPlaceholder')}
            value={recherche}
            onChange={(event) => setRecherche(event.currentTarget.value)}
            radius="md"
          />

          <Popover width={340} position="bottom-start" shadow="md">
            <Popover.Target>
              <Button variant="light" color="forest" radius="md" leftSection={<Filter size={16} aria-hidden="true" />}>
                {t('collectionDetail.filters')}
              </Button>
            </Popover.Target>
            <Popover.Dropdown>
              <Stack gap="sm">
                <Select
                  label={t('collectionDetail.readStatus')}
                  data={[
                    { value: 'a-lire', label: t('collectionDetail.unread') },
                    { value: 'lu', label: t('collectionDetail.read') },
                  ]}
                  clearable
                  value={filtres.lecture}
                  onChange={(lecture) => setFiltres({ ...filtres, lecture })}
                />
                <MultiSelect label={t('books.fields.auteurTexte')} data={options.auteurs} value={filtres.auteurs} onChange={(auteurs) => setFiltres({ ...filtres, auteurs })} searchable />
                <MultiSelect label={t('books.fields.editeur')} data={options.editeurs} value={filtres.editeurs} onChange={(editeurs) => setFiltres({ ...filtres, editeurs })} searchable />
                <MultiSelect label={t('books.fields.editionNom')} data={options.editions} value={filtres.editions} onChange={(editions) => setFiltres({ ...filtres, editions })} searchable />
                <MultiSelect label={t('books.fields.tome')} data={options.tomes} value={filtres.tomes} onChange={(tomes) => setFiltres({ ...filtres, tomes })} searchable />
                <MultiSelect label={t('collectionDetail.genres')} data={options.genres} value={filtres.genres} onChange={(genres) => setFiltres({ ...filtres, genres })} searchable />
                <Group grow>
                  <NumberInput label={t('collectionDetail.yearFrom')} value={filtres.anneeMin ?? undefined} onChange={(valeur) => setFiltres({ ...filtres, anneeMin: typeof valeur === 'number' ? valeur : null })} />
                  <NumberInput label={t('collectionDetail.yearTo')} value={filtres.anneeMax ?? undefined} onChange={(valeur) => setFiltres({ ...filtres, anneeMax: typeof valeur === 'number' ? valeur : null })} />
                </Group>
                <Group grow>
                  <NumberInput label={t('collectionDetail.noteMin')} min={0} max={5} value={filtres.noteMin ?? undefined} onChange={(valeur) => setFiltres({ ...filtres, noteMin: typeof valeur === 'number' ? valeur : null })} />
                  <NumberInput label={t('collectionDetail.noteMax')} min={0} max={5} value={filtres.noteMax ?? undefined} onChange={(valeur) => setFiltres({ ...filtres, noteMax: typeof valeur === 'number' ? valeur : null })} />
                </Group>
              </Stack>
            </Popover.Dropdown>
          </Popover>

          {afficherTableau ? (
            <div className="collection-tableau-colonnes">
              <Menu withinPortal shadow="md" position="bottom-start">
                <Menu.Target>
                  <Button variant="light" color="forest" radius="md" leftSection={<Columns3 size={16} aria-hidden="true" />}>
                    {t('collectionDetail.columns')}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  {columnsToggle.filter((colonne) => colonne.toggleable).map((colonne) => (
                    <Menu.Item
                      key={colonne.accessor}
                      leftSection={colonne.toggled ? <Check size={14} aria-hidden="true" /> : <span className="collection-tableau-menu-espace" />}
                      onClick={() => {
                        setColumnsToggle(columnsToggle.map((element) => (
                          element.accessor === colonne.accessor ? { ...element, toggled: !element.toggled } : element
                        )))
                      }}
                    >
                      {nomColonne(colonne.accessor, t)}
                    </Menu.Item>
                  ))}
                  <Menu.Divider />
                  <Menu.Item leftSection={<RotateCcw size={14} aria-hidden="true" />} onClick={resetColumnsToggle}>
                    {t('collectionDetail.resetColumns')}
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </div>
          ) : null}

          <div className="collection-tableau-actions-supplementaires">
            <Menu withinPortal shadow="md" position="bottom-end">
              <Menu.Target>
                <ActionIcon variant="light" color="forest" radius="md" size="lg" aria-label={t('collectionDetail.moreActions')}>
                  <SlidersHorizontal size={16} aria-hidden="true" />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                {choixAffichageMenu}
                <Menu.Item leftSection={<Download size={14} aria-hidden="true" />} onClick={exporterCsv}>
                  {t('collectionDetail.exportCsv')}
                </Menu.Item>
                <Menu.Divider />
                <Menu.Label>{t('collectionDetail.tableTextSize')}</Menu.Label>
                <Menu.Item
                  leftSection={tailleTypographie === 'normale' ? <Check size={14} aria-hidden="true" /> : <ALargeSmall size={14} aria-hidden="true" />}
                  onClick={() => setTailleTypographie('normale')}
                >
                  {t('collectionDetail.standardTextSize')}
                </Menu.Item>
                <Menu.Item
                  leftSection={tailleTypographie === 'grande' ? <Check size={14} aria-hidden="true" /> : <ALargeSmall size={14} aria-hidden="true" />}
                  onClick={() => setTailleTypographie('grande')}
                >
                  {t('collectionDetail.largeTextSize')}
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item leftSection={<Eraser size={14} aria-hidden="true" />} onClick={reinitialiserAffichage}>
                  {t('collectionDetail.resetDisplay')}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </div>

          {livresSontFiltres ? (
            <Text className="collection-tableau-compteur">
              {t('collectionDetail.resultsCountFiltered', { filtered: livresTries.length, total: livres.length })}
            </Text>
          ) : null}
        </Group>

        {livreIdsSelectionnes.length > 0 ? (
          <Group justify="space-between" gap="sm" className="collection-tableau-selection">
            <Text className="collection-tableau-selection-texte">
              {t(livreIdsSelectionnes.length > 1 ? 'collectionDetail.selectedBooksCountMany' : 'collectionDetail.selectedBooksCountOne', { count: livreIdsSelectionnes.length })}
            </Text>
            <Group gap="xs">
              {peutModifier ? <>
                <Button size="xs" variant="light" color="forest" leftSection={<Pencil size={14} aria-hidden="true" />} onClick={modifierSelection}>{t('collectionDetail.editBook')}</Button>
                <Button size="xs" variant="light" color="forest" loading={actionEnCours === 'lecture'} onClick={() => marquerSelectionComme(true)}>{t('collectionDetail.markRead')}</Button>
                <Button size="xs" variant="light" color="forest" loading={actionEnCours === 'lecture'} onClick={() => marquerSelectionComme(false)}>{t('collectionDetail.markUnread')}</Button>
                <Button size="xs" variant="light" color="forest" onClick={ouvrirSelectionAjoutCollection}>{t('collectionDetail.addToCollection')}</Button>
                <Button size="xs" variant="light" color="red" loading={actionEnCours === 'retrait'} onClick={retirerLivresSelectionnes}>{t('collectionDetail.removeFromCollection')}</Button>
              </> : null}
            </Group>
          </Group>
        ) : null}

        {filtresActifs ? (
          <Group gap="xs" className="collection-tableau-filtres-actifs">
            {construireChipsFiltres(filtres, t).map((chip) => (
              <Badge
                key={chip.cle}
                color="forest"
                variant="light"
                rightSection={<X size={12} aria-hidden="true" />}
                onClick={() => setFiltres(chip.retirer(filtres))}
              >
                {chip.libelle}
              </Badge>
            ))}
            <Button variant="subtle" color="forest" size="xs" onClick={() => setFiltres(filtresInitiaux)}>
              {t('collectionDetail.clearFilters')}
            </Button>
          </Group>
        ) : null}
      </div>

      {afficherTableau ? <DataTable
        className={`collection-tableau collection-tableau-dense collection-tableau-texte-${tailleTypographie}`}
        withTableBorder
        withColumnBorders
        borderRadius="sm"
        highlightOnHover
        idAccessor="livreId"
        records={livresTries}
        columns={colonnesAffichees}
        selectedRecords={livresSelectionnes}
        onSelectedRecordsChange={setLivresSelectionnes}
        selectionTrigger="cell"
        selectionCheckboxProps={{ size: 'xs' }}
        allRecordsSelectionCheckboxProps={{ 'aria-label': t('collectionDetail.selectVisible') }}
        getRecordSelectionCheckboxProps={(livre) => ({ 'aria-label': t('collectionDetail.selectBook', { titre: livre.titre }) })}
        rowBackgroundColor={(livre) => selectedIds.has(livre.livreId) ? 'rgba(126, 160, 90, 0.16)' : undefined}
        rowStyle={() => ({ height: hauteurLigne })}
        pinFirstColumn={!estAffichageMobile}
        pinLastColumn={!estAffichageMobile}
        horizontalSpacing="xs"
        sortStatus={tri}
        onSortStatusChange={setTri}
        noRecordsText={t('collectionDetail.noTableResults')}
        minHeight={220}
        height={estAffichageMobile
          ? Math.min(620, Math.max(220, livresTries.length * hauteurLigne + 58))
          : Math.min(820, Math.max(520, livresTries.length * hauteurLigne + 78))}
        styles={{ table: { minWidth: estAffichageMobile ? 290 : (tableWidth ?? 1120) } }}
        storeColumnsKey={`${clePreferencesTableau}-colonnes-${collectionId}`}
        onRowDoubleClick={({ record }) => ouvrirLivre(record)}
        onRowContextMenu={({ event, record }) => {
          event.preventDefault()
          setMenuContextuel({ livre: record, x: event.clientX, y: event.clientY })
        }}
      /> : null}

      {afficherTableau && menuContextuel ? (
        <Menu
          closeOnClickOutside
          opened
          onChange={(ouvert) => {
            if (!ouvert) {
              setMenuContextuel(null)
            }
          }}
          position="bottom-start"
          shadow="md"
          withinPortal
        >
          <Menu.Target>
            <div
              aria-hidden="true"
              className="collection-tableau-menu-cible"
              style={{ left: menuContextuel.x, top: menuContextuel.y }}
            />
          </Menu.Target>
          <Menu.Dropdown onMouseLeave={() => setMenuContextuel(null)}>
            {rendreActionsLivre(menuContextuel.livre, () => setMenuContextuel(null))}
          </Menu.Dropdown>
        </Menu>
      ) : null}

      <Modal opened={modalAjoutOuverte} onClose={() => setModalAjoutOuverte(false)} title={t('collectionDetail.addToCollection')} centered>
        <Stack gap="md">
          <Select
            label={t('collectionDetail.targetCollection')}
            data={collectionOptions}
            value={collectionDestinationId}
            onChange={setCollectionDestinationId}
            searchable
          />
          <Button
            color="forest"
            disabled={!collectionDestinationId}
            loading={actionEnCours === 'ajout-collection'}
            onClick={() => void ajouterSelectionACollection()}
          >
            {t('collectionDetail.addToCollection')}
          </Button>
        </Stack>
      </Modal>
    </Stack>
  )
}

function MicroCouvertureLivre({
  imageUrl,
  titre,
}: {
  imageUrl: string | null
  titre: string
}) {
  if (!imageUrl) {
    return <span className="collection-tableau-miniature-vide" title={titre} aria-hidden="true" />
  }

  return (
    <img
      className="collection-tableau-miniature"
      src={imageUrl}
      alt=""
      title={titre}
      loading="lazy"
    />
  )
}

function valeurVide() {
  return '—'
}

function valeurLivre(livre: CollectionLivreDto, champ: ChampEditable) {
  const valeur = livre[champ]
  return valeur === null || valeur === '' ? valeurVide() : String(valeur)
}

function valeurBruteLivre(livre: CollectionLivreDto, champ: ChampEditable) {
  const valeur = livre[champ]
  return valeur === null ? '' : String(valeur)
}

function construireModificationLivre(
  livre: CollectionLivreDto,
  champ: ChampEditable,
  valeur: string,
): ModifierLivreDto {
  return {
    auteurTexte: champ === 'auteurTexte' ? valeur.trim() : livre.auteurTexte,
    datePublication: champ === 'datePublication' ? valeur.trim() : (livre.datePublication ?? ''),
    description: livre.description ?? '',
    editeur: champ === 'editeur' ? valeur.trim() : (livre.editeur ?? ''),
    editionNom: champ === 'editionNom' ? valeur.trim() : (livre.editionNom ?? ''),
    tome: champ === 'tome' ? valeur.trim() : (livre.tome ?? ''),
    imageUrl: livre.imageUrl ?? '',
    note: champ === 'note' && valeur.trim() ? Number(valeur) : champ === 'note' ? null : livre.note,
    titre: champ === 'titre' ? valeur.trim() : livre.titre,
  }
}

function filtrerLivres(livres: CollectionLivreDto[], recherche: string, filtres: FiltresTableau) {
  const terme = normaliserTexte(recherche)

  return livres.filter((livre) => {
    const contenuRecherche = normaliserTexte([
      livre.titre,
      livre.auteurTexte,
      livre.isbn,
      livre.editeur,
      livre.editionNom,
      livre.tome,
      livre.genres.join(' '),
    ].join(' '))
    const annee = Number(extraireAnneePublication(livre.datePublication))

    return (!terme || contenuRecherche.includes(terme))
      && (!filtres.lecture || (filtres.lecture === 'lu' ? livre.lu : !livre.lu))
      && (filtres.auteurs.length === 0 || filtres.auteurs.includes(livre.auteurTexte))
      && (filtres.editeurs.length === 0 || filtres.editeurs.includes(livre.editeur ?? ''))
      && (filtres.editions.length === 0 || filtres.editions.includes(livre.editionNom ?? ''))
      && (filtres.tomes.length === 0 || filtres.tomes.includes(livre.tome ?? ''))
      && (filtres.genres.length === 0 || filtres.genres.some((genre) => livre.genres.includes(genre)))
      && (filtres.anneeMin === null || (!Number.isNaN(annee) && annee >= filtres.anneeMin))
      && (filtres.anneeMax === null || (!Number.isNaN(annee) && annee <= filtres.anneeMax))
      && (filtres.noteMin === null || ((livre.note ?? -1) >= filtres.noteMin))
      && (filtres.noteMax === null || ((livre.note ?? 6) <= filtres.noteMax))
  })
}

function trierLivres(livres: CollectionLivreDto[], tri: DataTableSortStatus<CollectionLivreDto>) {
  return [...livres].sort((premier, second) => {
    const premiereValeur = valeurTri(premier, tri.columnAccessor)
    const secondeValeur = valeurTri(second, tri.columnAccessor)
    const comparaison = typeof premiereValeur === 'number' && typeof secondeValeur === 'number'
      ? premiereValeur - secondeValeur
      : String(premiereValeur).localeCompare(String(secondeValeur), 'fr', { sensitivity: 'base' })

    return tri.direction === 'asc' ? comparaison : -comparaison
  })
}

function valeurTri(livre: CollectionLivreDto, colonne: keyof CollectionLivreDto | string) {
  if (colonne === 'datePublication') {
    return Number(extraireAnneePublication(livre.datePublication)) || 0
  }

  if (colonne === 'genres') {
    return livre.genres.join(', ')
  }

  const valeur = livre[colonne as keyof CollectionLivreDto]
  return typeof valeur === 'number' || typeof valeur === 'boolean' ? Number(valeur) : valeur ?? ''
}

function construireOptions(livres: CollectionLivreDto[]) {
  return {
    auteurs: valeursUniques(livres.map((livre) => livre.auteurTexte)),
    editions: valeursUniques(livres.map((livre) => livre.editionNom ?? '')),
    editeurs: valeursUniques(livres.map((livre) => livre.editeur ?? '')),
    genres: valeursUniques(livres.flatMap((livre) => livre.genres)),
    tomes: valeursUniques(livres.map((livre) => livre.tome ?? '')),
  }
}

function valeursUniques(valeurs: string[]) {
  return [...new Set(valeurs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'))
}

function normaliserTexte(valeur: string) {
  return valeur.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function formaterDateCourte(valeur: string | null) {
  if (!valeur) {
    return valeurVide()
  }

  return new Intl.DateTimeFormat('fr-FR').format(new Date(valeur))
}

function convertirEnCsv(lignes: Record<string, string | number | null>[]) {
  if (lignes.length === 0) {
    return ''
  }

  const entetes = Object.keys(lignes[0])
  const contenu = lignes.map((ligne) => entetes.map((entete) => echapperCsv(ligne[entete])).join(';'))
  return [entetes.join(';'), ...contenu].join('\n')
}

function echapperCsv(valeur: string | number | null) {
  const texte = String(valeur ?? '')
  return `"${texte.replaceAll('"', '""')}"`
}

function aDesFiltresActifs(filtres: FiltresTableau) {
  return filtres.lecture !== null
    || filtres.auteurs.length > 0
    || filtres.editeurs.length > 0
    || filtres.editions.length > 0
    || filtres.tomes.length > 0
    || filtres.genres.length > 0
    || filtres.anneeMin !== null
    || filtres.anneeMax !== null
    || filtres.noteMin !== null
    || filtres.noteMax !== null
}

function construireChipsFiltres(filtres: FiltresTableau, t: (key: string, options?: Record<string, unknown>) => string) {
  const chips: Array<{ cle: string, libelle: string, retirer: (filtresActuels: FiltresTableau) => FiltresTableau }> = []

  if (filtres.lecture) {
    chips.push({
      cle: 'lecture',
      libelle: `${t('collectionDetail.readStatus')} : ${filtres.lecture === 'lu' ? t('collectionDetail.read') : t('collectionDetail.unread')}`,
      retirer: (filtresActuels) => ({ ...filtresActuels, lecture: null }),
    })
  }

  for (const [cle, valeurs, libelle] of [
    ['auteurs', filtres.auteurs, t('books.fields.auteurTexte')],
    ['editeurs', filtres.editeurs, t('books.fields.editeur')],
    ['editions', filtres.editions, t('books.fields.editionNom')],
    ['tomes', filtres.tomes, t('books.fields.tome')],
    ['genres', filtres.genres, t('collectionDetail.genres')],
  ] as const) {
    if (valeurs.length > 0) {
      chips.push({
        cle,
        libelle: `${libelle} : ${valeurs.join(', ')}`,
        retirer: (filtresActuels) => ({ ...filtresActuels, [cle]: [] }),
      })
    }
  }

  if (filtres.anneeMin !== null || filtres.anneeMax !== null) {
    chips.push({
      cle: 'annee',
      libelle: `${t('collectionDetail.publicationYear')} : ${filtres.anneeMin ?? '…'}-${filtres.anneeMax ?? '…'}`,
      retirer: (filtresActuels) => ({ ...filtresActuels, anneeMin: null, anneeMax: null }),
    })
  }

  if (filtres.noteMin !== null || filtres.noteMax !== null) {
    chips.push({
      cle: 'note',
      libelle: `${t('books.fields.note')} : ${filtres.noteMin ?? '…'}-${filtres.noteMax ?? '…'}`,
      retirer: (filtresActuels) => ({ ...filtresActuels, noteMin: null, noteMax: null }),
    })
  }

  return chips
}

function nomColonne(accessor: string, t: (key: string) => string) {
  const correspondances: Record<string, string> = {
    actions: t('collectionDetail.actions'),
    auteurTexte: t('books.fields.auteurTexte'),
    dateAjoutCollection: t('collectionDetail.addedAt'),
    datePublication: t('collectionDetail.publicationYear'),
    editionNom: t('books.fields.editionNom'),
    editeur: t('books.fields.editeur'),
    genres: t('collectionDetail.genres'),
    imageUrl: t('collectionDetail.cover'),
    isbn: t('books.fields.isbn'),
    lu: t('collectionDetail.readStatus'),
    note: t('books.fields.note'),
    tome: t('books.fields.tome'),
    titre: t('books.fields.titre'),
  }

  return correspondances[accessor] ?? accessor
}

function normaliserFiltresTableau(filtres: FiltresTableau): FiltresTableau {
  return {
    auteurs: Array.isArray(filtres.auteurs) ? filtres.auteurs : [],
    editions: Array.isArray(filtres.editions) ? filtres.editions : [],
    editeurs: Array.isArray(filtres.editeurs) ? filtres.editeurs : [],
    genres: Array.isArray(filtres.genres) ? filtres.genres : [],
    tomes: Array.isArray(filtres.tomes) ? filtres.tomes : [],
    lecture: typeof filtres.lecture === 'string' || filtres.lecture === null ? filtres.lecture : null,
    noteMax: typeof filtres.noteMax === 'number' ? filtres.noteMax : null,
    noteMin: typeof filtres.noteMin === 'number' ? filtres.noteMin : null,
    anneeMax: typeof filtres.anneeMax === 'number' ? filtres.anneeMax : null,
    anneeMin: typeof filtres.anneeMin === 'number' ? filtres.anneeMin : null,
  }
}

export default ListeLivresCollection
