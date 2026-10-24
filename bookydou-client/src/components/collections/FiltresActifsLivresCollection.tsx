import { Badge, Button, Group } from '@mantine/core'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { filtresInitiaux, type FiltresTableau } from '../../modeles/tableauLivresCollection'
import { construireChipsFiltres } from '../../utils/tableauLivresCollection'

type FiltresActifsLivresCollectionProps = {
  filtres: FiltresTableau
  onFiltresChange: (filtres: FiltresTableau) => void
}

function FiltresActifsLivresCollection({ filtres, onFiltresChange }: FiltresActifsLivresCollectionProps) {
  const { t } = useTranslation()

  return (
    <Group gap="xs" className="collection-tableau-filtres-actifs">
      {construireChipsFiltres(filtres, t).map((chip) => (
        <Badge
          key={chip.cle}
          color="forest"
          variant="light"
          rightSection={<X size={12} aria-hidden="true" />}
          onClick={() => onFiltresChange(chip.retirer(filtres))}
        >
          {chip.libelle}
        </Badge>
      ))}
      <Button variant="subtle" color="forest" size="xs" onClick={() => onFiltresChange(filtresInitiaux)}>
        {t('collectionDetail.clearFilters')}
      </Button>
    </Group>
  )
}

export default FiltresActifsLivresCollection
