import { Group, Stack, Text, TextInput } from '@mantine/core'
import { useHotkeys } from '@mantine/hooks'
import { Search } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionDto, CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { ModifierLivreDto } from '../../dto/livres/LivreDto'
import { useActionsLivreCollection } from '../../hooks/useActionsLivreCollection'
import { useAffichageMobile } from '../../hooks/useAffichageMobile'
import { useColonnesTableurLivres } from '../../hooks/useColonnesTableurLivres'
import { useLargeursColonnesTableur } from '../../hooks/useLargeursColonnesTableur'
import { usePreferencesListeLivres } from '../../hooks/usePreferencesListeLivres'
import { useVisibiliteColonnesTableur } from '../../hooks/useVisibiliteColonnesTableur'
import type { ChampEditable, TailleTypographieTableau } from '../../modeles/tableauLivresCollection'
import { telechargerCsv } from '../../utils/exportCsv'
import { aDesFiltresActifs, construireLignesCsvLivres, construireModificationLivre } from '../../utils/tableauLivresCollection'
import BarreOutilsMobile from './BarreOutilsMobile'
import BarreSelectionLivresCollection from './BarreSelectionLivresCollection'
import BarreSelectionMobile from './BarreSelectionMobile'
import FiltresActifsLivresCollection from './FiltresActifsLivresCollection'
import FiltresLivresCollection from './FiltresLivresCollection'
import ListeLivresMobile from './ListeLivresMobile'
import MenuContextuelLivre from './MenuContextuelLivre'
import MenuColonnesTableauCollection from './MenuColonnesTableauCollection'
import MenuOptionsTableauCollection from './MenuOptionsTableauCollection'
import ModalesActionsLivres from './ModalesActionsLivres'
import PanneauFiltresMobile from './PanneauFiltresMobile'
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
  const {
    recherche, setRecherche, filtres, setFiltres, tri, setTri, tailleTypographie, setTailleTypographie,
    options, livresTries, reinitialiserPreferences,
  } = usePreferencesListeLivres(collectionId, livres)
  const [idsSelectionnes, setIdsSelectionnes] = useState<ReadonlySet<number>>(new Set())
  const [modeSelection, setModeSelection] = useState(false)
  const [actionEnCours, setActionEnCours] = useState<string | null>(null)
  const [modalAjoutOuverte, setModalAjoutOuverte] = useState(false)
  const [livreIdsARetirer, setLivreIdsARetirer] = useState<number[]>([])
  const [menuContextuel, setMenuContextuel] = useState<{ livre: CollectionLivreDto, x: number, y: number } | null>(null)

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

  const colonnes = useColonnesTableurLivres({ onOuvrirLivre: ouvrirLivre, onLectureChange: changerLectureLivre })
  const visibiliteColonnes = useVisibiliteColonnesTableur(collectionId, colonnes)
  const largeursColonnes = useLargeursColonnesTableur()
  async function executerAction(nomAction: string, action: () => Promise<void>) {
    setActionEnCours(nomAction)
    try {
      await action()
      quitterSelection()
    }
    finally {
      setActionEnCours(null)
    }
  }

  function quitterSelection() {
    setIdsSelectionnes(new Set())
    setModeSelection(false)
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
    if (premierLivreModifiable) modifierLivre(premierLivreModifiable)
  }

  function marquerSelectionComme(lu: boolean) {
    void executerAction('lecture', () => onLectureMasseChange(livreIdsSelectionnes, lu))
  }

  function retirerLivresSelectionnes() {
    setLivreIdsARetirer(livreIdsSelectionnes)
  }

  function exporterCsv() {
    telechargerCsv(`bookydou-collection-${collectionId}.csv`, construireLignesCsvLivres(livresTries, t))
  }

  function reinitialiserAffichage() {
    reinitialiserPreferences()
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

  const compteurFiltres = livresTries.length === livres.length ? null : (
    <Text className="collection-tableau-compteur">
      {t('collectionDetail.resultsCountFiltered', { filtered: livresTries.length, total: livres.length })}
    </Text>
  )
  const menuOptions = (
    <MenuOptionsTableauCollection
      choixAffichageMenu={choixAffichageMenu}
      onSelectionner={estAffichageMobile && afficherTableau ? () => setModeSelection(true) : undefined}
      tailleTypographie={tailleTypographie}
      onTailleTypographieChange={setTailleTypographie}
      onExporterCsv={exporterCsv}
      onReinitialiserAffichage={reinitialiserAffichage}
    />
  )
  const modales = (
    <ModalesActionsLivres
      ajout={{
        ouverte: modalAjoutOuverte,
        collectionIdCourante: collectionId,
        collections,
        ajoutEnCours: actionEnCours === 'ajout-collection',
        onFermer: () => setModalAjoutOuverte(false),
        onConfirmer: ajouterSelectionACollection,
      }}
      nombreLivresARetirer={livreIdsARetirer.length}
      retraitEnCours={actionEnCours === 'retrait'}
      onAnnulerRetrait={() => setLivreIdsARetirer([])}
      onConfirmerRetrait={() => void confirmerRetrait()}
    />
  )

  if (estAffichageMobile) {
    const filtresHorsLecture = { ...filtres, lecture: null }

    return (
      <div className="collection-tableau-zone bibliotheque-mobile">
        <BarreOutilsMobile
          recherche={recherche}
          filtres={filtres}
          tri={tri}
          boutonFiltres={<PanneauFiltresMobile filtres={filtres} options={options} nombreResultats={livresTries.length} onFiltresChange={setFiltres} />}
          menuOptions={menuOptions}
          onRechercheChange={setRecherche}
          onFiltresChange={setFiltres}
          onTriChange={setTri}
        />
        {aDesFiltresActifs(filtresHorsLecture) ? (
          <FiltresActifsLivresCollection filtres={filtresHorsLecture} onFiltresChange={(valeurs) => setFiltres({ ...valeurs, lecture: filtres.lecture })} />
        ) : null}
        {compteurFiltres}
        {afficherTableau ? (
          <ListeLivresMobile
            livres={livresTries}
            idsSelectionnes={idsSelectionnes}
            modeSelection={modeSelection}
            tailleTypographie={tailleTypographie}
            onOuvrirLivre={ouvrirLivre}
            onSelectionChange={(ids) => {
              setIdsSelectionnes(ids)
              setModeSelection(true)
            }}
          />
        ) : null}
        {modeSelection && afficherTableau ? (
          <BarreSelectionMobile
            {...proprietesBarreSelection}
            onAnnuler={quitterSelection}
            onToutSelectionner={() => setIdsSelectionnes(new Set(livresTries.map((livre) => livre.livreId)))}
          />
        ) : null}
        {modales}
      </div>
    )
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
            onFiltresChange={setFiltres}
          />

          {afficherTableau ? (
            <MenuColonnesTableauCollection
              compact
              colonnes={visibiliteColonnes.colonnesAffichables}
              onBasculerColonne={visibiliteColonnes.basculerColonne}
              onReinitialiser={visibiliteColonnes.reinitialiser}
            />
          ) : null}

          {menuOptions}

          {compteurFiltres}

          {actionsFinBarre}
        </Group>

        {livreIdsSelectionnes.length > 0 ? (
          <BarreSelectionLivresCollection {...proprietesBarreSelection} />
        ) : null}

        {aDesFiltresActifs(filtres) ? <FiltresActifsLivresCollection filtres={filtres} onFiltresChange={setFiltres} /> : null}
      </div>

      {afficherTableau ? (
        <TableurLivresCollection
          livres={livresTries}
          colonnes={visibiliteColonnes.colonnesVisibles}
          tri={tri}
          idsSelectionnes={idsSelectionnes}
          tailleTypographie={tailleTypographie}
          largeurs={largeursColonnes.largeurs}
          peutModifier={peutModifier}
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

      {modales}
    </Stack>
  )
}

export default ListeLivresCollection
