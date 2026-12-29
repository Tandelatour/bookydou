import { Button, Drawer, Group } from '@mantine/core'
import { Filter } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'

type PanneauFiltresMobileProps = {
  children: ReactNode
  filtresActifs: boolean
  nombreResultats: number
  onEffacer: () => void
}

// Sur téléphone, les filtres s'ouvrent depuis le bas de l'écran, avec le nombre de livres trouvés toujours visible.
function PanneauFiltresMobile({ children, filtresActifs, nombreResultats, onEffacer }: PanneauFiltresMobileProps) {
  const { t } = useTranslation()
  const [ouvert, setOuvert] = useState(false)

  return (
    <>
      <Button
        className="collection-tableau-bouton-filtres"
        variant={filtresActifs ? 'filled' : 'light'}
        color="forest"
        radius="md"
        leftSection={<Filter size={16} aria-hidden="true" />}
        onClick={() => setOuvert(true)}
      >
        {t('collectionDetail.filters')}
      </Button>
      <Drawer
        opened={ouvert}
        onClose={() => setOuvert(false)}
        position="bottom"
        size="auto"
        title={t('collectionDetail.filters')}
        classNames={{ content: 'panneau-bas-contenu', title: 'panneau-bas-titre' }}
      >
        {children}
        <Group grow className="panneau-filtres-actions">
          <Button variant="default" radius="xl" disabled={!filtresActifs} onClick={onEffacer}>
            {t('collectionDetail.clearFiltersShort')}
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
