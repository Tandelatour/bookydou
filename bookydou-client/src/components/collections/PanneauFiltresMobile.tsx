import { ActionIcon, Button, Collapse, Drawer, Group, Indicator, Stack, UnstyledButton } from '@mantine/core'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { filtresInitiaux } from '../../modeles/tableauLivresCollection'
import { aDesFiltresActifs } from '../../utils/tableauLivresCollection'
import { ChampsFiltresAvances, ChampsFiltresPrincipaux, type ChampsFiltresLivresProps } from './ChampsFiltresLivres'
import FiltresRapidesLecture from './FiltresRapidesLecture'

type PanneauFiltresMobileProps = ChampsFiltresLivresProps & {
  nombreResultats: number
}

// Sur téléphone, les filtres s'ouvrent depuis le bas : les critères courants d'abord, les autres repliés.
function PanneauFiltresMobile({ nombreResultats, ...proprietes }: PanneauFiltresMobileProps) {
  const { filtres, onFiltresChange } = proprietes
  const { t } = useTranslation()
  const filtresAvancesActifs = aDesFiltresActifs({ ...filtres, lecture: null, genres: [], auteurs: [] })
  const [ouvert, setOuvert] = useState(false)
  const [avancesOuverts, setAvancesOuverts] = useState(filtresAvancesActifs)

  return (
    <>
      <Indicator color="forest" size={10} offset={6} disabled={!aDesFiltresActifs({ ...filtres, lecture: null })}>
        <ActionIcon variant="light" color="forest" radius="xl" size={44} aria-label={t('collectionDetail.filters')} onClick={() => setOuvert(true)}>
          <SlidersHorizontal size={19} aria-hidden="true" />
        </ActionIcon>
      </Indicator>
      <Drawer
        opened={ouvert}
        onClose={() => setOuvert(false)}
        position="bottom"
        size="auto"
        title={t('collectionDetail.filters')}
        classNames={{ content: 'panneau-bas-contenu', title: 'panneau-bas-titre' }}
      >
        <Stack gap="md">
          <div>
            <span className="panneau-filtres-libelle">{t('collectionDetail.readingStatus')}</span>
            <FiltresRapidesLecture lecture={filtres.lecture} onLectureChange={(lecture) => onFiltresChange({ ...filtres, lecture })} />
          </div>
          <ChampsFiltresPrincipaux {...proprietes} />
          <UnstyledButton className="panneau-filtres-avances" aria-expanded={avancesOuverts} onClick={() => setAvancesOuverts(!avancesOuverts)}>
            {t('collectionDetail.advancedFilters')}
            <ChevronDown size={18} aria-hidden="true" className={avancesOuverts ? 'chevron-ouvert' : undefined} />
          </UnstyledButton>
          <Collapse expanded={avancesOuverts}>
            <Stack gap="sm">
              <ChampsFiltresAvances {...proprietes} />
            </Stack>
          </Collapse>
        </Stack>
        <Group grow className="panneau-filtres-actions">
          <Button variant="subtle" color="forest" radius="xl" disabled={!aDesFiltresActifs(filtres)} onClick={() => onFiltresChange(filtresInitiaux)}>
            {t('collectionDetail.resetFilters')}
          </Button>
          <Button color="forest" radius="xl" onClick={() => setOuvert(false)}>
            {t(nombreResultats > 1 ? 'collectionDetail.showResultsMany' : 'collectionDetail.showResultsOne', { count: nombreResultats })}
          </Button>
        </Group>
      </Drawer>
    </>
  )
}

export default PanneauFiltresMobile
