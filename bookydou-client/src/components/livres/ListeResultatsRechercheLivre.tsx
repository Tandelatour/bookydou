import { Badge, Group, Paper, Stack, Text } from '@mantine/core'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CreerLivreDto } from '../../dto/livres/LivreDto'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type ListeResultatsRechercheLivreProps = {
  onChoisirSuggestion: (suggestion: CreerLivreDto) => void
  suggestionSelectionnee: CreerLivreDto | null
  suggestions: CreerLivreDto[]
}

function ListeResultatsRechercheLivre({
  onChoisirSuggestion,
  suggestionSelectionnee,
  suggestions,
}: ListeResultatsRechercheLivreProps) {
  const { t } = useTranslation()
  const suggestionSelectionneeCle = suggestionSelectionnee
    ? construireCleSuggestion(suggestionSelectionnee)
    : null

  return (
    <Stack gap="sm">
      <Group justify="space-between" gap="xs" className="ajout-livre-entete-liste-resultats">
        <Text className="ajout-livre-sous-titre">{t('books.suggestionsTitle')}</Text>
        <Badge radius="xl" variant="light" color="forest" className="ajout-livre-badge">
          {t('books.searchResultCount', { count: suggestions.length })}
        </Badge>
      </Group>

      <div className="ajout-livre-resultats-liste" role="listbox" aria-label={t('books.suggestionsTitle')}>
        {suggestions.map((suggestion, index) => {
          const cleSuggestion = construireCleSuggestion(suggestion)
          const estSelectionnee = suggestionSelectionneeCle === cleSuggestion
          const metaSecondaire = construireMetaSecondaire(
            suggestion.editeur,
            extraireAnneePublication(suggestion.datePublication),
            suggestion.isbn,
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
                <CouvertureLivre format="compact" imageUrl={suggestion.imageUrl} titre={suggestion.titre || suggestion.isbn} />
                <Stack gap={4} className="ajout-livre-resultat-corps">
                  <Text className="ajout-livre-titre-carte">{suggestion.titre || suggestion.isbn}</Text>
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
    </Stack>
  )
}

function construireCleSuggestion(suggestion: CreerLivreDto) {
  return `${suggestion.isbn}|${suggestion.titre}|${suggestion.auteurTexte}`
}

function construireMetaSecondaire(
  editeur: string,
  annee: string | null,
  isbn: string,
  valeurParDefaut: string,
) {
  return [editeur || valeurParDefaut, annee || valeurParDefaut, isbn]
    .filter(Boolean)
    .join(' / ')
}

export default ListeResultatsRechercheLivre
