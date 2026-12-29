import { Badge, Button, Group, Paper, Stack, Text } from '@mantine/core'
import { Check, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SuggestionLivreDto } from '../../dto/livres/LivreDto'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type ListeResultatsRechercheLivreProps = {
  onChoisirSuggestion: (suggestion: SuggestionLivreDto) => void
  suggestionSelectionnee: SuggestionLivreDto | null
  suggestions: SuggestionLivreDto[]
}

const NOMBRE_RESULTATS_INITIAL = 5
const NOMBRE_RESULTATS_SUPPLEMENTAIRES = 10

function ListeResultatsRechercheLivre({
  onChoisirSuggestion,
  suggestionSelectionnee,
  suggestions,
}: ListeResultatsRechercheLivreProps) {
  const { t } = useTranslation()
  const nombreInitial = compterResultatsInitiaux(suggestions)
  const [nombreAffiches, setNombreAffiches] = useState(nombreInitial)
  const [suggestionsAffichees, setSuggestionsAffichees] = useState(suggestions)
  const suggestionSelectionneeCle = suggestionSelectionnee
    ? construireCleSuggestion(suggestionSelectionnee)
    : null

  // Une nouvelle recherche repart des meilleurs résultats seulement.
  if (suggestionsAffichees !== suggestions) {
    setSuggestionsAffichees(suggestions)
    setNombreAffiches(nombreInitial)
  }

  const nombreRestants = suggestions.length - nombreAffiches

  return (
    <Stack gap="sm">
      <Group justify="space-between" gap="xs" className="ajout-livre-entete-liste-resultats">
        <Text className="ajout-livre-sous-titre">{t('books.suggestionsTitle')}</Text>
        <Badge radius="xl" variant="light" color="forest" className="ajout-livre-badge">
          {t('books.searchResultCount', { count: Math.min(suggestions.length, Math.max(nombreAffiches, compterPrincipales(suggestions))) })}
        </Badge>
      </Group>

      <div className="ajout-livre-resultats-liste" role="listbox" aria-label={t('books.suggestionsTitle')}>
        {suggestions.slice(0, nombreAffiches).map((suggestion, index) => {
          const cleSuggestion = construireCleSuggestion(suggestion)
          const estSelectionnee = suggestionSelectionneeCle === cleSuggestion
          const metaSecondaire = construireMetaSecondaire(
            suggestion.editeur,
            suggestion.tome,
            extraireAnneePublication(suggestion.datePublication),
            suggestion.isbn ?? t('books.isbnMissing'),
            t('bookDetail.notProvided'),
          )

          return (
            <Paper
              key={`${cleSuggestion}-${index}`}
              className={`ajout-livre-resultat${estSelectionnee ? ' ajout-livre-resultat-selectionne' : ''}`}
              radius="xl"
              p="sm"
              withBorder
              component="button"
              type="button"
              role="option"
              aria-pressed={estSelectionnee}
              onClick={() => {
                onChoisirSuggestion(suggestion)
              }}
            >
              <Group wrap="nowrap" gap="sm" className="ajout-livre-resultat-ligne">
                <CouvertureLivre format="compact" imageUrl={suggestion.imageUrl ?? ''} titre={suggestion.titre || suggestion.isbn || t('books.isbnMissing')} />
                <Stack gap={4} className="ajout-livre-resultat-corps">
                  <Text className="ajout-livre-titre-carte">{suggestion.titre || suggestion.isbn || t('books.isbnMissing')}</Text>
                  <Text className="ajout-livre-resultat-auteur">{suggestion.auteurTexte}</Text>
                  <Text className="ajout-livre-resultat-meta">{metaSecondaire}</Text>
                </Stack>
                <div className={`ajout-livre-resultat-marqueur${estSelectionnee ? ' est-actif' : ''}`} aria-hidden="true">
                  <Check size={16} />
                </div>
              </Group>
            </Paper>
          )
        })}
      </div>

      {nombreRestants > 0 ? (
        <Button
          variant="light"
          color="forest"
          radius="xl"
          className="ajout-livre-bouton-plus-resultats"
          leftSection={<ChevronDown size={16} aria-hidden="true" />}
          onClick={() => setNombreAffiches((nombre) => nombre + NOMBRE_RESULTATS_SUPPLEMENTAIRES)}
        >
          {t('books.showMoreResults', { count: Math.min(nombreRestants, NOMBRE_RESULTATS_SUPPLEMENTAIRES) })}
        </Button>
      ) : null}
    </Stack>
  )
}

// Les livres peu connus arrivent en fin de liste et n'apparaissent qu'à la demande.
function compterPrincipales(suggestions: SuggestionLivreDto[]) {
  return suggestions.filter((suggestion) => !suggestion.estSecondaire).length
}

function compterResultatsInitiaux(suggestions: SuggestionLivreDto[]) {
  return Math.min(NOMBRE_RESULTATS_INITIAL, compterPrincipales(suggestions) || NOMBRE_RESULTATS_INITIAL)
}

function construireCleSuggestion(suggestion: SuggestionLivreDto) {
  return `${suggestion.isbn ?? ''}|${suggestion.titre}|${suggestion.auteurTexte}`
}

function construireMetaSecondaire(
  editeur: string | null,
  tome: string | null,
  annee: string | null,
  isbn: string | null,
  valeurParDefaut: string,
) {
  return [editeur || valeurParDefaut, tome || null, annee || valeurParDefaut, isbn || valeurParDefaut]
    .filter(Boolean)
    .join(' / ')
}

export default ListeResultatsRechercheLivre
