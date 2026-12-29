import { Badge, Loader, Paper, Text } from '@mantine/core'
import { Library, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { LivreDto, SuggestionLivreDto } from '../../dto/livres/LivreDto'

type MenuSuggestionsRechercheLivreProps = {
  estEnCoursRecherche: boolean
  estVisible: boolean
  livreExistant: LivreDto | null
  onChoisirSerie: (nom: string) => void
  onChoisirSuggestion: (suggestion: SuggestionLivreDto) => void
  propositionsSeries: string[]
  suggestions: SuggestionLivreDto[]
  termeRecherche: string
}

function MenuSuggestionsRechercheLivre({
  estEnCoursRecherche,
  estVisible,
  livreExistant,
  onChoisirSerie,
  onChoisirSuggestion,
  propositionsSeries,
  suggestions,
  termeRecherche,
}: MenuSuggestionsRechercheLivreProps) {
  const { t } = useTranslation()

  if (!estVisible) {
    return null
  }

  return (
    <Paper
      className="ajout-livre-menu-suggestions"
      radius="md"
      p={0}
      shadow="lg"
      withBorder
      role="listbox"
      aria-label={t('books.searchAutocompleteTitle')}
    >
      {propositionsSeries.map((nom) => (
        <button
          key={nom}
          type="button"
          className="ajout-livre-menu-suggestion"
          role="option"
          aria-selected="false"
          onMouseDown={(event) => {
            event.preventDefault()
          }}
          onClick={() => {
            onChoisirSerie(nom)
          }}
        >
          <div className="ajout-livre-menu-icone" aria-hidden="true">
            <Library size={16} strokeWidth={2.2} />
          </div>
          <div className="ajout-livre-menu-contenu">
            <Text component="span" className="ajout-livre-menu-texte">{nom}</Text>
            <Text component="span" className="ajout-livre-menu-meta">{t('books.series.seeAll')}</Text>
          </div>
        </button>
      ))}

      {estEnCoursRecherche ? (
        <div className="ajout-livre-menu-etat">
          <Loader size="xs" color="forest" />
          <Text className="espace-utilisateur-meta">{t('books.searchAutocompleteLoading')}</Text>
        </div>
      ) : null}

      {livreExistant ? (
        <div className="ajout-livre-menu-suggestion ajout-livre-menu-suggestion-existante">
          <div className="ajout-livre-menu-icone" aria-hidden="true">
            <Search size={16} strokeWidth={2.2} />
          </div>
          <div className="ajout-livre-menu-contenu">
            <Text component="span" className="ajout-livre-menu-texte">
              {rendreTexteSuggestion(livreExistant.titre, termeRecherche)}
            </Text>
            <Text component="span" className="ajout-livre-menu-meta">
              {livreExistant.auteurTexte}
            </Text>
          </div>
          <Badge radius="xl" variant="light" color="forest">
            {t('books.searchAutocompleteExisting')}
          </Badge>
        </div>
      ) : null}

      {suggestions.map((suggestion, index) => {
        const titreSuggestion = suggestion.titre || suggestion.isbn || t('books.isbnMissing')

        return (
          <button
            key={`${suggestion.isbn}|${suggestion.titre}|${suggestion.auteurTexte}|${index}`}
            type="button"
            className="ajout-livre-menu-suggestion"
            role="option"
            aria-selected="false"
            aria-label={`${titreSuggestion}, ${suggestion.auteurTexte}`}
            onMouseDown={(event) => {
              event.preventDefault()
            }}
            onClick={() => {
              onChoisirSuggestion(suggestion)
            }}
          >
            <div className="ajout-livre-menu-icone" aria-hidden="true">
              <Search size={16} strokeWidth={2.2} />
            </div>
            <div className="ajout-livre-menu-contenu">
              <Text component="span" className="ajout-livre-menu-texte">
                {rendreTexteSuggestion(titreSuggestion, termeRecherche)}
              </Text>
              <Text component="span" className="ajout-livre-menu-meta">
              {construireMetaSuggestion(suggestion, t('books.isbnMissing'))}
              </Text>
            </div>
          </button>
        )
      })}
    </Paper>
  )
}

function rendreTexteSuggestion(titreSuggestion: string, termeRecherche: string) {
  const termeNettoye = termeRecherche.trim()

  if (!termeNettoye) {
    return titreSuggestion
  }

  const titreMinuscule = titreSuggestion.toLocaleLowerCase()
  const termeMinuscule = termeNettoye.toLocaleLowerCase()
  const indexCorrespondance = titreMinuscule.indexOf(termeMinuscule)

  if (indexCorrespondance < 0) {
    return titreSuggestion
  }

  const debut = titreSuggestion.slice(0, indexCorrespondance + termeNettoye.length)
  const fin = titreSuggestion.slice(indexCorrespondance + termeNettoye.length)

  if (!fin) {
    return titreSuggestion
  }

  return (
    <>
      <span>{debut}</span>
      <span className="ajout-livre-menu-complement">{fin}</span>
    </>
  )
}

function construireMetaSuggestion(suggestion: SuggestionLivreDto, isbnManquant: string) {
  return [
    suggestion.auteurTexte,
    suggestion.editeur,
    suggestion.tome,
    suggestion.isbn || isbnManquant,
  ]
    .filter(Boolean)
    .join(' · ')
}

export default MenuSuggestionsRechercheLivre
