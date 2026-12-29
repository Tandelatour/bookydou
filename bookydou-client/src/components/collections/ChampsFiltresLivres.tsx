import { Group, MultiSelect, NumberInput, Select, Stack } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import type { FiltresTableau } from '../../modeles/tableauLivresCollection'
import type { OptionsFiltresLivres } from '../../utils/tableauLivresCollection'

type ChampsFiltresLivresProps = {
  filtres: FiltresTableau
  options: OptionsFiltresLivres
  onFiltresChange: (filtres: FiltresTableau) => void
}

function ChampsFiltresLivres({ filtres, options, onFiltresChange }: ChampsFiltresLivresProps) {
  const { t } = useTranslation()
  const nombreOuNul = (valeur: string | number) => typeof valeur === 'number' ? valeur : null

  return (
    <Stack gap="sm">
      <Select
        label={t('collectionDetail.readStatus')}
        data={[
          { value: 'a-lire', label: t('collectionDetail.unread') },
          { value: 'lu', label: t('collectionDetail.read') },
        ]}
        clearable
        value={filtres.lecture}
        onChange={(lecture) => onFiltresChange({ ...filtres, lecture })}
      />
      <MultiSelect label={t('books.fields.auteurTexte')} data={options.auteurs} value={filtres.auteurs} onChange={(auteurs) => onFiltresChange({ ...filtres, auteurs })} searchable />
      <MultiSelect label={t('books.fields.editeur')} data={options.editeurs} value={filtres.editeurs} onChange={(editeurs) => onFiltresChange({ ...filtres, editeurs })} searchable />
      <MultiSelect label={t('books.fields.editionNom')} data={options.editions} value={filtres.editions} onChange={(editions) => onFiltresChange({ ...filtres, editions })} searchable />
      <MultiSelect label={t('books.fields.tome')} data={options.tomes} value={filtres.tomes} onChange={(tomes) => onFiltresChange({ ...filtres, tomes })} searchable />
      <MultiSelect label={t('collectionDetail.genres')} data={options.genres} value={filtres.genres} onChange={(genres) => onFiltresChange({ ...filtres, genres })} searchable />
      <Group grow>
        <NumberInput label={t('collectionDetail.yearFrom')} value={filtres.anneeMin ?? undefined} onChange={(valeur) => onFiltresChange({ ...filtres, anneeMin: nombreOuNul(valeur) })} />
        <NumberInput label={t('collectionDetail.yearTo')} value={filtres.anneeMax ?? undefined} onChange={(valeur) => onFiltresChange({ ...filtres, anneeMax: nombreOuNul(valeur) })} />
      </Group>
      <Group grow>
        <NumberInput label={t('collectionDetail.noteMin')} min={0} max={5} value={filtres.noteMin ?? undefined} onChange={(valeur) => onFiltresChange({ ...filtres, noteMin: nombreOuNul(valeur) })} />
        <NumberInput label={t('collectionDetail.noteMax')} min={0} max={5} value={filtres.noteMax ?? undefined} onChange={(valeur) => onFiltresChange({ ...filtres, noteMax: nombreOuNul(valeur) })} />
      </Group>
    </Stack>
  )
}

export default ChampsFiltresLivres
