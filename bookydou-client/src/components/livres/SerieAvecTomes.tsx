import { Button, Paper } from '@mantine/core'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SerieLivresDto, TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { construireCleTome } from '../../hooks/useRechercheSeries'
import LigneTomeSerie from './LigneTomeSerie'

type SerieAvecTomesProps = {
  clesCochees: ReadonlySet<string>
  estOuverteInitialement: boolean
  estPartielle: boolean
  livreIdsARetirer: ReadonlySet<number>
  onCocherTomes: (serie: SerieLivresDto, tomes: TomeSerieDto[], cocher: boolean) => void
  peutRetirer: boolean
  serie: SerieLivresDto
}

const NOMBRE_MAX_NUMEROS_AFFICHES = 12

// Trous dans la numérotation : signalés, mais jamais présentés comme de vrais livres.
function trouverNumerosAbsents(tomes: TomeSerieDto[]): number[] {
  const numeros = new Set(tomes.map((tome) => tome.numero))
  const dernier = Math.max(0, ...numeros)
  const absents: number[] = []
  for (let numero = 1; numero < dernier && absents.length <= NOMBRE_MAX_NUMEROS_AFFICHES; numero += 1) {
    if (!numeros.has(numero)) {
      absents.push(numero)
    }
  }
  return absents
}

function SerieAvecTomes({
  clesCochees,
  estOuverteInitialement,
  estPartielle,
  livreIdsARetirer,
  onCocherTomes,
  peutRetirer,
  serie,
}: SerieAvecTomesProps) {
  const { t } = useTranslation()
  const [estOuverte, setEstOuverte] = useState(estOuverteInitialement)
  const identifiantListe = useId()
  const tomesManquants = serie.tomes.filter((tome) => tome.livreIdDansCollection === null)
  const numerosAbsents = estPartielle ? [] : trouverNumerosAbsents(serie.tomes)
  const nombrePresents = serie.tomes.length - tomesManquants.length
  const tousCoches = tomesManquants.length > 0
    && tomesManquants.every((tome) => clesCochees.has(construireCleTome(serie, tome)))

  return (
    <Paper className="serie-livres" radius="lg" withBorder>
      <div className="serie-livres-entete">
        <button
          type="button"
          className="serie-livres-bouton"
          aria-expanded={estOuverte}
          aria-controls={identifiantListe}
          onClick={() => setEstOuverte((ouverte) => !ouverte)}
        >
          <ChevronDown size={20} aria-hidden="true" className={estOuverte ? 'serie-livres-chevron-ouvert' : undefined} />
          <span>
            <span className="serie-livres-nom">{serie.nom}</span>
            <span className="serie-livres-compte">
              {t('books.series.ownedCount', { presents: nombrePresents, total: serie.tomes.length })}
            </span>
          </span>
        </button>
        {estOuverte && tomesManquants.length > 0 ? (
          <Button
            size="xs"
            radius="xl"
            variant="light"
            color="forest"
            className="serie-livres-tout-cocher"
            onClick={() => onCocherTomes(serie, tomesManquants, !tousCoches)}
          >
            {t(tousCoches ? 'books.series.uncheckAll' : 'books.series.checkAll')}
          </Button>
        ) : null}
      </div>

      {estOuverte && tomesManquants.length > 0 ? (
        <p className="serie-livres-astuce">{t('books.series.swipeHint')}</p>
      ) : null}
      {estOuverte && nombrePresents > 0 && peutRetirer ? (
        <p className="serie-livres-astuce">{t('books.series.removeHint')}</p>
      ) : null}
      {estOuverte ? (
        <ul id={identifiantListe} className="serie-livres-tomes">
          {serie.tomes.map((tome) => {
            const cle = construireCleTome(serie, tome)
            return (
              <LigneTomeSerie
                key={tome.numero}
                estARetirer={tome.livreIdDansCollection !== null && livreIdsARetirer.has(tome.livreIdDansCollection)}
                estCoche={clesCochees.has(cle)}
                onCocher={(cocher) => onCocherTomes(serie, [tome], cocher)}
                peutRetirer={peutRetirer}
                tome={tome}
              />
            )
          })}
        </ul>
      ) : null}
      {estOuverte && numerosAbsents.length > 0 && numerosAbsents.length <= NOMBRE_MAX_NUMEROS_AFFICHES ? (
        <p className="serie-livres-numeros-absents">
          {t('books.series.missingNumbers', { count: numerosAbsents.length, numeros: numerosAbsents.join(', ') })}
        </p>
      ) : null}
    </Paper>
  )
}

export default SerieAvecTomes
