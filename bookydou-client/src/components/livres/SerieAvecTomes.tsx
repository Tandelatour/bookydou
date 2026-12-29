import { Button, Checkbox, Paper } from '@mantine/core'
import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SerieLivresDto, TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { construireCleTome } from '../../hooks/useRechercheSeries'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type SerieAvecTomesProps = {
  clesCochees: ReadonlySet<string>
  estOuverteInitialement: boolean
  estPartielle: boolean
  onCocherTomes: (serie: SerieLivresDto, tomes: TomeSerieDto[], cocher: boolean) => void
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

function SerieAvecTomes({ clesCochees, estOuverteInitialement, estPartielle, onCocherTomes, serie }: SerieAvecTomesProps) {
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

      {estOuverte ? (
        <ul id={identifiantListe} className="serie-livres-tomes">
          {serie.tomes.map((tome) => {
            const estPresent = tome.livreIdDansCollection !== null
            const details = [tome.livre.editeur, extraireAnneePublication(tome.livre.datePublication)].filter(Boolean).join(' · ')

            return (
              <li key={tome.numero}>
                <label className={`serie-livres-tome${estPresent ? ' serie-livres-tome-present' : ''}`}>
                  <Checkbox
                    color="forest"
                    size="md"
                    checked={estPresent || clesCochees.has(construireCleTome(serie, tome))}
                    disabled={estPresent}
                    onChange={(event) => onCocherTomes(serie, [tome], event.currentTarget.checked)}
                  />
                  <CouvertureLivre format="compact" imageUrl={tome.livre.imageUrl} titre={t('bookDetail.tomeValue', { tome: tome.numero })} />
                  <span className="serie-livres-tome-corps">
                    <span className="serie-livres-tome-numero">{t('bookDetail.tomeValue', { tome: tome.numero })}</span>
                    {tome.titre ? <span className="serie-livres-tome-titre">{tome.titre}</span> : null}
                    <span className="serie-livres-tome-details">
                      {estPresent ? t('books.series.alreadyOwned') : details}
                    </span>
                  </span>
                </label>
              </li>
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
