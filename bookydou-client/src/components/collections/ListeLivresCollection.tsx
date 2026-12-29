import { Group, Stack, Text, TextInput } from '@mantine/core'
import { useHotkeys } from '@mantine/hooks'
import { Search } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionDto, CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { ModifierLivreDto } from '../../dto/livres/LivreDto'
import { useActionsLivreCollection } from '../../hooks/useActionsLivreCollection'
import { useAffichageMobile } from '../../hooks/useAffichageMobile'
import { useColonnesTableurLivres } from '../../hooks/useColonnesTableurLivres'
import { useEtatLocal } from '../../hooks/useEtatLocal'
import { useLargeursColonnesTableur } from '../../hooks/useLargeursColonnesTableur'
import { useVisibiliteColonnesTableur } from '../../hooks/useVisibiliteColonnesTableur'
import {
  clePreferencesTableau,
  colonnesMobile,
  filtresInitiaux,
  triInitial,
  type ChampEditable,
  type FiltresTableau,
  type TailleTypographieTableau,
  type TriTableau,
} from '../../modeles/tableauLivresCollection'
import { telechargerCsv } from '../../utils/exportCsv'
import {
  aDesFiltresActifs,
  construireOptions,
  filtrerLivres,
  construireLignesCsvLivres,
  construireModificationLivre,
  normaliserFiltresTableau,
  trierLivres,
} from '../../utils/tableauLivresCollection'
import BarreSelectionLivresCollection from './BarreSelectionLivresCollection'
import BarreSelectionMobile from './BarreSelectionMobile'
import FiltresActifsLivresCollection from './FiltresActifsLivresCollection'
import FiltresLivresCollection from './FiltresLivresCollection'
import MenuContextuelLivre from './MenuContextuelLivre'
import MenuColonnesTableauCollection from './MenuColonnesTableauCollection'
import MenuOptionsTableauCollection from './MenuOptionsTableauCollection'
import ModalAjoutLivresCollection from './ModalAjoutLivresCollection'
import ModalConfirmationCollection from './ModalConfirmationCollection'
import TableurLivresCollection from './TableurLivresCollection'

type ListeLivresCollectionProps = {
  collectionId: number
  collections: CollectionDto[]
  livres: CollectionLivreDto[]
  onAjouterLivresACollection: (collectionIdCible: number, livreIds: number[]) => Promise<void>
  onLectureMasseChange: (livreIds: number[], lu: boolean) => Promise<void>
  onLivreModifier: (livreId: number, donnees: ModifierLivreDto) => Promise<void>
  onLivreNoter: (livreId: number, valeur: string) => Promise<void>
  onRetirerLivres: (livreIds: number[]) => Promise<void>
  peutModifier?: boolean
  afficherTableau?: boolean
  onLivresFiltresChange?: (livres: CollectionLivreDto[]) => void
  onTailleTypographieChange?: (taille: TailleTypographieTableau) => void
  choixAffichageMenu?: ReactNode
  actionsDebutBarre?: ReactNode
  actionsFinBarre?: ReactNode
}

function ListeLivresCollection({
  collectionId,
  collections,
  livres,
  onAjouterLivresACollection,
  onLectureMasseChange,
  onLivreModifier,
  onLivreNoter,
  onRetirerLivres,
  peutModifier = true,
  afficherTableau = true,
  onLivresFiltresChange,
  onTailleTypographieChange,
  choixAffichageMenu,
  actionsDebutBarre,
  actionsFinBarre,
}: ListeLivresCollectionProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const estAffichageMobile = useAffichageMobile()
  const rechercheRef = useRef<HTMLInputElement>(null)
  const [recherche, setRecherche] = useEtatLocal(`${clePreferencesTableau}-recherche-${collectionId}`, '')
  const [filtresBruts, setFiltres] = useEtatLocal<FiltresTableau>(`${clePreferencesTableau}-filtres-${collectionId}`, filtresInitiaux)
  const [tri, setTri] = useEtatLocal<TriTableau>(`${clePreferencesTableau}-tri-${collectionId}`, triInitial)
  const [tailleTypographie, setTailleTypographie] = useEtatLocal<TailleTypographieTableau>(
    `${clePreferencesTableau}-taille-typographie`,
    'normale',
  )
  const [idsSelectionnes, setIdsSelectionnes] = useState<ReadonlySet<number>>(new Set())
  const [actionEnCours, setActionEnCours] = useState<string | null>(null)
  const [modalAjoutOuverte, setModalAjoutOuverte] = useState(false)
  const [livreIdsARetirer, setLivreIdsARetirer] = useState<number[]>([])
  const [menuContextuel, setMenuContextuel] = useState<{ livre: CollectionLivreDto, x: number, y: number } | null>(null)

  const filtres = useMemo(() => normaliserFiltresTableau(filtresBruts), [filtresBruts])
  const options = useMemo(() => construireOptions(livres), [livres])
  const livresFiltres = useMemo(() => filtrerLivres(livres, recherche, filtres), [filtres, livres, recherche])
  const livresTries = useMemo(() => trierLivres(livresFiltres, tri), [livresFiltres, tri])

  useHotkeys([
    ['mod+K', () => rechercheRef.current?.focus()],
    ['mod+F', () => rechercheRef.current?.focus()],
    ['/', () => rechercheRef.current?.focus()],
    ['Escape', () => setMenuContextuel(null)],
  ])

  useEffect(() => {
    onLivresFiltresChange?.(livresTries)
  }, [livresTries, onLivresFiltresChange])

  useEffect(() => {
    onTailleTypographieChange?.(tailleTypographie)
  }, [onTailleTypographieChange, tailleTypographie])

  const livreIdsSelectionnes = livres.filter((livre) => idsSelectionnes.has(livre.livreId)).map((livre) => livre.livreId)
  const premierLivreModifiable = livres.find((livre) => idsSelectionnes.has(livre.livreId) && livre.peutModifier !== false)
  const livresSontFiltres = livresTries.length !== livres.length

  const changerLectureLivre = (livre: CollectionLivreDto, lu: boolean) => {
    void executerAction('lecture', () => onLectureMasseChange([livre.livreId], lu))
  }

  const rendreActionsLivre = useActionsLivreCollection({
    peutModifier,
    onOuvrir: ouvrirLivre,
    onModifier: modifierLivre,
    onLectureChange: changerLectureLivre,
    onRetirer: (livre) => setLivreIdsARetirer([livre.livreId]),
  })

  const colonnes = useColonnesTableurLivres({ estAffichageMobile, onOuvrirLivre: ouvrirLivre, onLectureChange: changerLectureLivre })
  const visibiliteColonnes = useVisibiliteColonnesTableur(collectionId, colonnes)
  const largeursColonnes = useLargeursColonnesTableur()
  const colonnesAffichees = estAffichageMobile
    ? colonnes.filter((colonne) => colonnesMobile.includes(colonne.cle))
    : visibiliteColonnes.colonnesVisibles

  async function executerAction(nomAction: string, action: () => Promise<void>) {
    setActionEnCours(nomAction)
    try {
      await action()
      setIdsSelectionnes(new Set())
    }
    finally {
      setActionEnCours(null)
    }
  }

  async function confirmerRetrait() {
    const livreIds = livreIdsARetirer
    await executerAction('retrait', () => onRetirerLivres(livreIds))
    setLivreIdsARetirer([])
  }

  async function ajouterSelectionACollection(collectionIdCible: number) {
    await executerAction('ajout-collection', async () => {
      await onAjouterLivresACollection(collectionIdCible, livreIdsSelectionnes)
      setModalAjoutOuverte(false)
    })
  }

  function ouvrirLivre(livre: CollectionLivreDto) {
    void navigate(`/livres/${livre.livreId}?collectionId=${collectionId}`)
  }

  function modifierLivre(livre: CollectionLivreDto) {
    void navigate(`/livres/${livre.livreId}/modifier?collectionId=${collectionId}`)
  }

  function modifierCellule(livre: CollectionLivreDto, champ: ChampEditable, valeur: string) {
    if (champ === 'note') {
      void onLivreNoter(livre.livreId, valeur)
      return
    }

    void onLivreModifier(livre.livreId, construireModificationLivre(livre, champ, valeur))
  }

  function modifierSelection() {
    if (premierLivreModifiable) {
      modifierLivre(premierLivreModifiable)
    }
  }

  function marquerSelectionComme(lu: boolean) {
    if (livreIdsSelectionnes.length === 0) {
      return
    }

    void executerAction('lecture', () => onLectureMasseChange(livreIdsSelectionnes, lu))
  }

  function retirerLivresSelectionnes() {
    if (livreIdsSelectionnes.length > 0) {
      setLivreIdsARetirer(livreIdsSelectionnes)
    }
  }

  function exporterCsv() {
    telechargerCsv(`bookydou-collection-${collectionId}.csv`, construireLignesCsvLivres(livresTries, t))
  }

  function reinitialiserAffichage() {
    setRecherche('')
    setFiltres(filtresInitiaux)
    setTri(triInitial)
    setTailleTypographie('normale')
    visibiliteColonnes.reinitialiser()
    largeursColonnes.reinitialiser()
  }

  const proprietesBarreSelection = {
    nombreSelectionnes: livreIdsSelectionnes.length,
    peutModifier,
    peutModifierFiche: premierLivreModifiable !== undefined,
    actionEnCours,
    onModifier: modifierSelection,
    onMarquerLecture: marquerSelectionComme,
    onAjouterACollection: () => setModalAjoutOuverte(true),
    onRetirer: retirerLivresSelectionnes,
  }

  return (
    <Stack gap="xs" className="collection-tableau-zone">
      <div className="collection-tableau-toolbar">
        <Group gap="xs" align="flex-start" className="collection-tableau-outils">
          {actionsDebutBarre}

          <TextInput
            ref={rechercheRef}
            className="collection-tableau-recherche"
            leftSection={<Search size={16} aria-hidden="true" />}
            placeholder={t('collectionDetail.searchPlaceholder')}
            value={recherche}
            onChange={(event) => setRecherche(event.currentTarget.value)}
            radius="md"
          />

          <FiltresLivresCollection
            filtres={filtres}
            options={options}
            estAffichageMobile={estAffichageMobile}
            nombreResultats={livresTries.length}
            onFiltresChange={setFiltres}
          />

          {afficherTableau ? (
            <MenuColonnesTableauCollection
              compact={!estAffichageMobile}
              colonnes={visibiliteColonnes.colonnesAffichables}
              onBasculerColonne={visibiliteColonnes.basculerColonne}
              onReinitialiser={visibiliteColonnes.reinitialiser}
            />
          ) : null}

          <MenuOptionsTableauCollection
            choixAffichageMenu={choixAffichageMenu}
            tailleTypographie={tailleTypographie}
            onTailleTypographieChange={setTailleTypographie}
            onExporterCsv={exporterCsv}
            onReinitialiserAffichage={reinitialiserAffichage}
          />

          {livresSontFiltres ? (
            <Text className="collection-tableau-compteur">
              {t('collectionDetail.resultsCountFiltered', { filtered: livresTries.length, total: livres.length })}
            </Text>
          ) : null}

          {actionsFinBarre}
        </Group>

        {livreIdsSelectionnes.length > 0 ? (
          estAffichageMobile
            ? <BarreSelectionMobile {...proprietesBarreSelection} onAnnuler={() => setIdsSelectionnes(new Set())} />
            : <BarreSelectionLivresCollection {...proprietesBarreSelection} />
        ) : null}

        {aDesFiltresActifs(filtres) ? <FiltresActifsLivresCollection filtres={filtres} onFiltresChange={setFiltres} /> : null}
      </div>

      {afficherTableau ? (
        <TableurLivresCollection
          livres={livresTries}
          colonnes={colonnesAffichees}
          tri={tri}
          idsSelectionnes={idsSelectionnes}
          tailleTypographie={tailleTypographie}
          largeurs={largeursColonnes.largeurs}
          peutModifier={peutModifier}
          estAffichageMobile={estAffichageMobile}
          onTriChange={setTri}
          onRedimensionnerColonne={largeursColonnes.redimensionnerColonne}
          onReinitialiserLargeurColonne={largeursColonnes.reinitialiserColonne}
          onSelectionChange={setIdsSelectionnes}
          onModifierCellule={modifierCellule}
          onOuvrirLivre={ouvrirLivre}
          onMenuContextuel={(livre, x, y) => setMenuContextuel({ livre, x, y })}
          rendreActionsLivre={rendreActionsLivre}
        />
      ) : null}

      {afficherTableau && menuContextuel ? (
        <MenuContextuelLivre
          x={menuContextuel.x}
          y={menuContextuel.y}
          actions={rendreActionsLivre(menuContextuel.livre, () => setMenuContextuel(null))}
          onFermer={() => setMenuContextuel(null)}
        />
      ) : null}

      <ModalAjoutLivresCollection
        ouverte={modalAjoutOuverte}
        collectionIdCourante={collectionId}
        collections={collections}
        ajoutEnCours={actionEnCours === 'ajout-collection'}
        onFermer={() => setModalAjoutOuverte(false)}
        onConfirmer={ajouterSelectionACollection}
      />
      <ModalConfirmationCollection
        ouverte={livreIdsARetirer.length > 0}
        titre={t('collectionDetail.removeFromCollection')}
        message={t('collectionDetail.removeConfirm', { count: livreIdsARetirer.length })}
        libelleConfirmation={t('collectionDetail.removeFromCollection')}
        actionEnCours={actionEnCours === 'retrait'}
        onFermer={() => setLivreIdsARetirer([])}
        onConfirmer={() => void confirmerRetrait()}
      />
    </Stack>
  )
}

export default ListeLivresCollection
