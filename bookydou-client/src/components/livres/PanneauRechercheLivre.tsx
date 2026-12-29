import { Badge, Button, Group, Loader, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { Camera, ChevronDown, PencilLine, ScanLine, Search } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { CreerLivreDto, LivreDto, SuggestionLivreDto } from '../../dto/livres/LivreDto'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'
import ListeResultatsRechercheLivre from './ListeResultatsRechercheLivre'
import MenuSuggestionsRechercheLivre from './MenuSuggestionsRechercheLivre'
const ScannerIsbn = lazy(() => import('./ScannerIsbn'))

type PanneauRechercheLivreProps = {
  collectionId: string | null
  estEnCoursCreation: boolean
  estEnCoursAjoutExistant: boolean
  estEnCoursRecherche: boolean
  estEnCoursSuggestion: boolean
  livreExistant: LivreDto | null
  livreExistantInstantane: LivreDto | null
  onAjouterLivreExistant: (continuer: boolean) => Promise<void>
  onChoisirSerie: (nom: string) => void
  onChoisirSuggestion: (suggestion: SuggestionLivreDto) => void
  onCompleterManuellement: () => void
  onCreerDepuisSelection: (continuer: boolean) => Promise<void>
  onIsbnDetecte: (isbn: string) => void
  onRecherche: () => Promise<void>
  onScannerOuvertChange: (ouvert: boolean) => void
  onTermeRechercheChange: (termeRecherche: string) => void
  panneauSeries: ReactNode
  propositionsSeries: string[]
  scannerOuvert: boolean
  suggestionSelectionnee: SuggestionLivreDto | null
  suggestions: SuggestionLivreDto[]
  suggestionsInstantanees: SuggestionLivreDto[]
  termeRecherche: string
  valeursSelectionnees: CreerLivreDto
  selecteurCollection: ReactNode
}

function PanneauRechercheLivre({
  collectionId,
  estEnCoursCreation,
  estEnCoursAjoutExistant,
  estEnCoursRecherche,
  estEnCoursSuggestion,
  livreExistant,
  livreExistantInstantane,
  onAjouterLivreExistant,
  onChoisirSerie,
  onChoisirSuggestion,
  onCompleterManuellement,
  onCreerDepuisSelection,
  onIsbnDetecte,
  onRecherche,
  onScannerOuvertChange,
  onTermeRechercheChange,
  panneauSeries,
  propositionsSeries,
  scannerOuvert,
  suggestionSelectionnee,
  suggestions,
  suggestionsInstantanees,
  termeRecherche,
  valeursSelectionnees,
  selecteurCollection,
}: PanneauRechercheLivreProps) {
  const { t } = useTranslation()
  const [menuSuggestionsOuvert, setMenuSuggestionsOuvert] = useState(false)
  const [autresResultatsVisibles, setAutresResultatsVisibles] = useState(false)
  const menuSuggestionsVisible = menuSuggestionsOuvert && (
    estEnCoursSuggestion ||
    livreExistantInstantane !== null ||
    propositionsSeries.length > 0 ||
    suggestionsInstantanees.length > 0
  )

  return (
    <Stack gap="lg" className="ajout-livre-panneau">
      <form
        className="ajout-livre-formulaire-recherche"
        onSubmit={(event) => {
          event.preventDefault()
          setMenuSuggestionsOuvert(false)
          setAutresResultatsVisibles(false)
          void onRecherche()
        }}
      >
        <div className="ajout-livre-zone-saisie">
          <TextInput
            aria-label={t('books.searchInputLabel')}
            placeholder={t('books.searchInputPlaceholder')}
            value={termeRecherche}
            onChange={(event) => {
              onTermeRechercheChange(event.currentTarget.value)
            }}
            onFocus={() => {
              setMenuSuggestionsOuvert(true)
            }}
            onBlur={() => {
              setMenuSuggestionsOuvert(false)
            }}
            rightSection={estEnCoursSuggestion && !estEnCoursRecherche ? <Loader size={18} color="forest" /> : null}
            radius="xl"
            className="espace-utilisateur-champ-large"
          />
          <MenuSuggestionsRechercheLivre
            estEnCoursRecherche={estEnCoursSuggestion}
            estVisible={menuSuggestionsVisible}
            livreExistant={livreExistantInstantane}
            onChoisirSerie={(nom) => {
              setMenuSuggestionsOuvert(false)
              onChoisirSerie(nom)
            }}
            propositionsSeries={propositionsSeries}
            onChoisirSuggestion={(suggestion) => {
              setMenuSuggestionsOuvert(false)
              onChoisirSuggestion(suggestion)
            }}
            suggestions={suggestionsInstantanees}
            termeRecherche={termeRecherche}
          />
        </div>
        <Button
          type="submit"
          radius="xl"
          color="forest"
          loading={estEnCoursRecherche}
          leftSection={<Search size={18} aria-hidden="true" />}
          className="ajout-livre-bouton-recherche"
        >
          {t('books.searchAction')}
        </Button>
        <Button
          type="button"
          radius="xl"
          color="forest"
          size="lg"
          leftSection={<Camera size={20} aria-hidden="true" />}
          rightSection={<ScanLine size={20} aria-hidden="true" />}
          className="ajout-livre-bouton-scanner"
          onClick={() => {
            onScannerOuvertChange(true)
          }}
        >
          {t('books.scanner.openAction')}
        </Button>
      </form>

      <Suspense fallback={null}>
        <ScannerIsbn
          ouvert={scannerOuvert}
          onFermer={() => {
            onScannerOuvertChange(false)
          }}
          onIsbnDetecte={(isbn) => {
            onScannerOuvertChange(false)
            onIsbnDetecte(isbn)
          }}
        />
      </Suspense>

      {panneauSeries}

      {livreExistant ? (
        <Paper className="espace-utilisateur-carte espace-utilisateur-carte-secondaire" radius="xl" p="lg">
          <Stack gap="md">
            <Group justify="space-between" align="flex-start" className="ajout-livre-entete-resultat">
              <div>
                <Text className="ajout-livre-sous-titre">{t('books.searchFoundExisting')}</Text>
              </div>
              <Badge radius="xl" variant="outline" color="forest">
                {livreExistant.isbn}
              </Badge>
            </Group>

            <Group className="espace-utilisateur-livre-apercu" wrap="nowrap">
              <CouvertureLivre imageUrl={livreExistant.imageUrl} titre={livreExistant.titre} />
              <Stack gap="sm" className="espace-utilisateur-livre-apercu-corps">
                <Title order={3} className="espace-utilisateur-titre">
                  {livreExistant.titre}
                </Title>
                <Text className="espace-utilisateur-texte">{livreExistant.auteurTexte}</Text>
                <Text className="espace-utilisateur-meta">
                  {livreExistant.editeur || t('bookDetail.notProvided')}
                  {livreExistant.tome ? ` / ${livreExistant.tome}` : ''}
                  {' / '}
                  {extraireAnneePublication(livreExistant.datePublication) || t('bookDetail.notProvided')}
                </Text>
              </Stack>
            </Group>
            {selecteurCollection}
            <Group>
              <Button
                component={Link}
                to={`/livres/${livreExistant.livreId}`}
                radius="xl"
                variant="light"
                color="forest"
              >
                {t('books.openExisting')}
              </Button>
              {collectionId ? (
                <>
                  <Button radius="xl" color="forest" loading={estEnCoursAjoutExistant} onClick={() => void onAjouterLivreExistant(false)}>
                    {t('books.addExistingToCollection')}
                  </Button>
                  <Button radius="xl" variant="light" color="forest" disabled={estEnCoursAjoutExistant} onClick={() => void onAjouterLivreExistant(true)}>
                    {t('books.addAndContinue')}
                  </Button>
                </>
              ) : null}
            </Group>
          </Stack>
        </Paper>
      ) : null}

      {suggestionSelectionnee ? (
        <Paper
          className="espace-utilisateur-carte espace-utilisateur-carte-selectionnee ajout-livre-selection"
          radius="xl"
          p="lg"
        >
          <Stack gap="md">
            <Group justify="space-between" align="flex-start" className="ajout-livre-entete-resultat">
              <div>
                <Text className="ajout-livre-sous-titre">{t('books.selectedSuggestionTitle')}</Text>
                <Text className="espace-utilisateur-meta">{t('books.manualEditableHint')}</Text>
              </div>
              {valeursSelectionnees.isbn ? (
                <Badge radius="xl" variant="outline" color="forest">
                  {valeursSelectionnees.isbn}
                </Badge>
              ) : (
                <Badge radius="xl" variant="light" color="gray">
                  {t('books.isbnMissing')}
                </Badge>
              )}
            </Group>

            <Group className="espace-utilisateur-livre-apercu" wrap="nowrap">
              <CouvertureLivre
                imageUrl={valeursSelectionnees.imageUrl}
                titre={valeursSelectionnees.titre || valeursSelectionnees.isbn}
              />
              <Stack gap="xs" className="espace-utilisateur-livre-apercu-corps">
                <Title order={3} className="espace-utilisateur-titre">
                  {valeursSelectionnees.titre || valeursSelectionnees.isbn}
                </Title>
                <Text className="espace-utilisateur-texte">{valeursSelectionnees.auteurTexte}</Text>
                <Text className="espace-utilisateur-meta">
                  {valeursSelectionnees.editeur || t('bookDetail.notProvided')}
                  {valeursSelectionnees.tome ? ` / ${valeursSelectionnees.tome}` : ''}
                  {' / '}
                  {extraireAnneePublication(valeursSelectionnees.datePublication) || t('bookDetail.notProvided')}
                </Text>
              </Stack>
            </Group>

            <Stack gap="md">
              <Button
                radius="xl"
                variant="subtle"
                color="forest"
                className="ajout-livre-bouton-details"
                leftSection={<PencilLine size={18} aria-hidden="true" />}
                onClick={onCompleterManuellement}
              >
                {t('books.completeManually')}
              </Button>
              {selecteurCollection}
              <Group className="ajout-livre-actions-selection">
                {suggestionSelectionnee.estAjoutable ? (
                  <>
                    <Button
                      radius="xl"
                      color="forest"
                      loading={estEnCoursCreation}
                      onClick={() => {
                        void onCreerDepuisSelection(false)
                      }}
                    >
                      {collectionId ? t('books.createAndAdd') : t('books.createAction')}
                    </Button>
                    {collectionId ? (
                      <Button
                        radius="xl"
                        variant="light"
                        color="forest"
                        disabled={estEnCoursCreation}
                        onClick={() => {
                          void onCreerDepuisSelection(true)
                        }}
                      >
                        {t('books.addAndContinue')}
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <Text className="espace-utilisateur-meta">{t('books.manualRequiredWithoutIsbn')}</Text>
                )}
              </Group>
            </Stack>
          </Stack>
        </Paper>
      ) : null}

      {/* Une fois le livre choisi, l'écran sert à vérifier et enregistrer : la liste se replie. */}
      {suggestionSelectionnee && suggestions.length > 1 && !autresResultatsVisibles ? (
        <Button
          radius="xl"
          variant="subtle"
          color="forest"
          leftSection={<ChevronDown size={16} aria-hidden="true" />}
          onClick={() => setAutresResultatsVisibles(true)}
        >
          {t('books.otherResults')}
        </Button>
      ) : null}

      {suggestions.length > 0 && (!suggestionSelectionnee || autresResultatsVisibles) ? (
        <ListeResultatsRechercheLivre
          onChoisirSuggestion={(suggestion) => {
            setAutresResultatsVisibles(false)
            onChoisirSuggestion(suggestion)
          }}
          suggestionSelectionnee={suggestionSelectionnee}
          suggestions={suggestions}
        />
      ) : null}
    </Stack>
  )
}

export default PanneauRechercheLivre
