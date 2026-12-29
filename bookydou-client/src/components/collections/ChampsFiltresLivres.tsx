import { Group, MultiSelect, NumberInput, Select, Stack } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import type { FiltresTableau } from '../../modeles/tableauLivresCollection'
import type { OptionsFiltresLivres } from '../../utils/tableauLivresCollection'

export type ChampsFiltresLivresProps = {
  filtres: FiltresTableau
  options: OptionsFiltresLivres
  onFiltresChange: (filtres: FiltresTableau) => void
}

export function ChampsFiltresPrincipaux({ filtres, options, onFiltresChange }: ChampsFiltresLivresProps) {
  const { t } = useTranslation()

  return (
    <>
      <MultiSelect
        label={t('collectionDetail.genres')}
        placeholder={filtres.genres.length === 0 ? t('collectionDetail.allGenres') : undefined}
        data={options.genres}
        value={filtres.genres}
        onChange={(genres) => onFiltresChange({ ...filtres, genres })}
        searchable
      />
      <MultiSelect
        label={t('books.fields.auteurTexte')}
        placeholder={filtres.auteurs.length === 0 ? t('collectionDetail.allAuthors') : undefined}
        data={options.auteurs}
        value={filtres.auteurs}
        onChange={(auteurs) => onFiltresChange({ ...filtres, auteurs })}
        searchable
      />
    </>
  )
}

export function ChampsFiltresAvances({ filtres, options, onFiltresChange }: ChampsFiltresLivresProps) {
  const { t } = useTranslation()
  const nombreOuNul = (valeur: string | number) => typeof valeur === 'number' ? valeur : null

  return (
    <>
      <MultiSelect label={t('books.fields.editeur')} data={options.editeurs} value={filtres.editeurs} onChange={(editeurs) => onFiltresChange({ ...filtres, editeurs })} searchable />
      <MultiSelect label={t('books.fields.editionNom')} data={options.editions} value={filtres.editions} onChange={(editions) => onFiltresChange({ ...filtres, editions })} searchable />
      <MultiSelect label={t('books.fields.tome')} data={options.tomes} value={filtres.tomes} onChange={(tomes) => onFiltresChange({ ...filtres, tomes })} searchable />
      <Group grow>
        <NumberInput label={t('collectionDetail.yearFrom')} value={filtres.anneeMin ?? ''} onChange={(valeur) => onFiltresChange({ ...filtres, anneeMin: nombreOuNul(valeur) })} />
        <NumberInput label={t('collectionDetail.yearTo')} value={filtres.anneeMax ?? ''} onChange={(valeur) => onFiltresChange({ ...filtres, anneeMax: nombreOuNul(valeur) })} />
      </Group>
      <Group grow>
        <NumberInput label={t('collectionDetail.noteMin')} min={0} max={5} value={filtres.noteMin ?? ''} onChange={(valeur) => onFiltresChange({ ...filtres, noteMin: nombreOuNul(valeur) })} />
        <NumberInput label={t('collectionDetail.noteMax')} min={0} max={5} value={filtres.noteMax ?? ''} onChange={(valeur) => onFiltresChange({ ...filtres, noteMax: nombreOuNul(valeur) })} />
      </Group>
    </>
  )
}

function ChampsFiltresLivres(proprietes: ChampsFiltresLivresProps) {
  const { t } = useTranslation()
  const { filtres, onFiltresChange } = proprietes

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
      <ChampsFiltresPrincipaux {...proprietes} />
      <ChampsFiltresAvances {...proprietes} />
    </Stack>
  )
}

export default ChampsFiltresLivres
