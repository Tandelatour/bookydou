import { Alert, Button, Loader, Stack, Text } from '@mantine/core'
import { ChevronDown, CircleAlert, Plus } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { SerieLivresDto, TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import type { useRechercheSeries } from '../../hooks/useRechercheSeries'
import SerieAvecTomes from './SerieAvecTomes'

const NOMBRE_SERIES_INITIAL = 3

type PanneauSeriesLivresProps = {
  confirmationAjout: ReactNode
  onAjouter: () => void
  onAjouterTome: (serie: SerieLivresDto, tome: TomeSerieDto) => void
  recherche: ReturnType<typeof useRechercheSeries>
  selecteurCollection: ReactNode
}

function PanneauSeriesLivres({ confirmationAjout, onAjouter, onAjouterTome, recherche, selecteurCollection }: PanneauSeriesLivresProps) {
  const { t } = useTranslation()
  // Les séries dérivées restent accessibles, sans encombrer celles que l'on cherche le plus souvent.
  const [nomSerieDepliee, setNomSerieDepliee] = useState<string | null>(null)
  const premiereSerie = recherche.series[0]?.nom ?? null
  const series = nomSerieDepliee !== null && nomSerieDepliee === premiereSerie
    ? recherche.series
    : recherche.series.slice(0, NOMBRE_SERIES_INITIAL)
  const nombreSeriesMasquees = recherche.series.length - series.length

  if (recherche.estEnCoursRecherche) {
    return (
      <div className="series-livres-chargement" role="status">
        <Loader size="sm" color="forest" />
        <Text className="espace-utilisateur-meta">{t('books.series.loading')}</Text>
      </div>
    )
  }

  if (recherche.series.length === 0) {
    return null
  }

  return (
    <Stack gap="sm">
      <div>
        <Text className="ajout-livre-sous-titre">{t('books.series.title')}</Text>
        {recherche.termeCorrige ? (
          <Text className="espace-utilisateur-meta">{t('books.series.corrected', { nom: recherche.termeCorrige })}</Text>
        ) : null}
        {recherche.estPartiel ? (
          <Text className="espace-utilisateur-meta" role="status">
            {recherche.estEnCoursComplement ? <Loader size="xs" color="forest" mr="xs" /> : null}
            {t(recherche.estEnCoursComplement ? 'books.series.completing' : 'books.series.partial')}
          </Text>
        ) : null}
      </div>

      {selecteurCollection}

      {series.map((serie, index) => (
        <SerieAvecTomes
          key={serie.nom}
          clesCochees={recherche.clesCochees}
          clesEnAjout={recherche.clesEnAjout}
          estOuverteInitialement={index === 0}
          estPartielle={recherche.estPartiel}
          onAjouterTome={onAjouterTome}
          onCocherTomes={recherche.cocherTomes}
          serie={serie}
        />
      ))}

      {nombreSeriesMasquees > 0 ? (
        <Button
          variant="subtle"
          color="forest"
          radius="xl"
          leftSection={<ChevronDown size={16} aria-hidden="true" />}
          onClick={() => setNomSerieDepliee(premiereSerie)}
        >
          {t('books.series.showMore', { count: nombreSeriesMasquees })}
        </Button>
      ) : null}

      {recherche.messageErreur ? (
        <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
          {recherche.messageErreur}
        </Alert>
      ) : null}

      {recherche.nombreTomesAAjouter > 0 ? (
        <div className="series-livres-barre-ajout">
          <Button
            fullWidth
            size="md"
            radius="xl"
            color="forest"
            loading={recherche.estEnCoursAjout}
            leftSection={<Plus size={18} aria-hidden="true" />}
            onClick={onAjouter}
          >
            {t('books.series.addAction', { count: recherche.nombreTomesAAjouter })}
          </Button>
        </div>
      ) : null}

      {recherche.nombreTomesAAjouter === 0 && confirmationAjout ? (
        <div className="series-livres-barre-ajout">{confirmationAjout}</div>
      ) : null}
    </Stack>
  )
}

export default PanneauSeriesLivres
