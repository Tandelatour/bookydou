import { Badge, Button, Group, Loader, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { PencilLine, ScanLine, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { CreerLivreDto, LivreDto } from '../../dto/livres/LivreDto'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'
import ListeResultatsRechercheLivre from './ListeResultatsRechercheLivre'
import MenuSuggestionsRechercheLivre from './MenuSuggestionsRechercheLivre'
import ScannerIsbn from './ScannerIsbn'

type PanneauRechercheLivreProps = {
  collectionId: string | null
  estEnCoursCreation: boolean
  estEnCoursRecherche: boolean
  estEnCoursSuggestion: boolean
  livreExistant: LivreDto | null
  livreExistantInstantane: LivreDto | null
  onAjouterLivreExistant: () => Promise<void>
  onChoisirSuggestion: (suggestion: CreerLivreDto) => void
  onCompleterManuellement: () => void
  onCreerDepuisSelection: () => Promise<void>
  onIsbnDetecte: (isbn: string) => void
  onRecherche: () => Promise<void>
  onTermeRechercheChange: (termeRecherche: string) => void
  suggestionSelectionnee: CreerLivreDto | null
  suggestions: CreerLivreDto[]
  suggestionsInstantanees: CreerLivreDto[]
  termeRecherche: string
  valeursSelectionnees: CreerLivreDto
}

function PanneauRechercheLivre({
  collectionId,
  estEnCoursCreation,
  estEnCoursRecherche,
  estEnCoursSuggestion,
  livreExistant,
  livreExistantInstantane,
  onAjouterLivreExistant,
  onChoisirSuggestion,
  onCompleterManuellement,
  onCreerDepuisSelection,
  onIsbnDetecte,
  onRecherche,
  onTermeRechercheChange,
  suggestionSelectionnee,
  suggestions,
  suggestionsInstantanees,
  termeRecherche,
  valeursSelectionnees,
}: PanneauRechercheLivreProps) {
  const { t } = useTranslation()
  const [menuSuggestionsOuvert, setMenuSuggestionsOuvert] = useState(false)
  const [scannerOuvert, setScannerOuvert] = useState(false)
  const menuSuggestionsVisible = menuSuggestionsOuvert && (
    estEnCoursSuggestion ||
    livreExistantInstantane !== null ||
    suggestionsInstantanees.length > 0
  )

  return (
    <Stack gap="lg" className="ajout-livre-panneau">
      <form
        className="ajout-livre-formulaire-recherche"
        onSubmit={(event) => {
          event.preventDefault()
          setMenuSuggestionsOuvert(false)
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
            onChoisirSuggestion={(suggestion) => {
              setMenuSuggestionsOuvert(false)
              onChoisirSuggestion(suggestion)
            }}
            suggestions={suggestionsInstantanees}
            termeRecherche={termeRecherche}
          />
        </div>
        <Group gap="sm" className="ajout-livre-actions-recherche">
          <Button
            type="button"
            radius="xl"
            variant="light"
            color="forest"
            leftSection={<ScanLine size={18} aria-hidden="true" />}
            onClick={() => {
              setScannerOuvert(true)
            }}
          >
            {t('books.scanner.openAction')}
          </Button>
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
        </Group>
      </form>

      <ScannerIsbn
        ouvert={scannerOuvert}
        onFermer={() => {
          setScannerOuvert(false)
        }}
        onIsbnDetecte={(isbn) => {
          setScannerOuvert(false)
          onIsbnDetecte(isbn)
        }}
      />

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
                  {' / '}
                  {extraireAnneePublication(livreExistant.datePublication) || t('bookDetail.notProvided')}
                </Text>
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
                    <Button radius="xl" color="forest" onClick={() => void onAjouterLivreExistant()}>
                      {t('books.addExistingToCollection')}
                    </Button>
                  ) : null}
                </Group>
              </Stack>
            </Group>
          </Stack>
        </Paper>
      ) : null}

      {suggestions.length > 0 ? (
        <ListeResultatsRechercheLivre
          onChoisirSuggestion={onChoisirSuggestion}
          suggestionSelectionnee={suggestionSelectionnee}
          suggestions={suggestions}
        />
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
              ) : null}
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
                  {' / '}
                  {extraireAnneePublication(valeursSelectionnees.datePublication) || t('bookDetail.notProvided')}
                </Text>
              </Stack>
            </Group>

            <Group className="ajout-livre-actions-selection">
              <Button
                radius="xl"
                color="forest"
                loading={estEnCoursCreation}
                onClick={() => {
                  void onCreerDepuisSelection()
                }}
              >
                {collectionId ? t('books.createAndAdd') : t('books.createAction')}
              </Button>
              <Button
                radius="xl"
                variant="light"
                color="forest"
                leftSection={<PencilLine size={18} aria-hidden="true" />}
                onClick={onCompleterManuellement}
              >
                {t('books.completeManually')}
              </Button>
            </Group>
          </Stack>
        </Paper>
      ) : null}
    </Stack>
  )
}

export default PanneauRechercheLivre
