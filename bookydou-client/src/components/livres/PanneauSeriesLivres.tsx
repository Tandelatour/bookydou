import { Alert, Button, Loader, Stack, Text } from '@mantine/core'
import { CircleAlert, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { useRechercheSeries } from '../../hooks/useRechercheSeries'
import SerieAvecTomes from './SerieAvecTomes'

type PanneauSeriesLivresProps = {
  confirmationAjout: ReactNode
  onAjouter: () => void
  recherche: ReturnType<typeof useRechercheSeries>
  selecteurCollection: ReactNode
}

function PanneauSeriesLivres({ confirmationAjout, onAjouter, recherche, selecteurCollection }: PanneauSeriesLivresProps) {
  const { t } = useTranslation()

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

      {recherche.series.map((serie, index) => (
        <SerieAvecTomes
          key={serie.nom}
          clesCochees={recherche.clesCochees}
          estOuverteInitialement={index === 0}
          estPartielle={recherche.estPartiel}
          onCocherTomes={recherche.cocherTomes}
          serie={serie}
        />
      ))}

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
