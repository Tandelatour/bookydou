import { SegmentedControl, Stack, Text } from '@mantine/core'

type SelecteurLangueProps = {
  langueActive: 'fr' | 'en'
  libelle: string
  onChangerLangue: (langue: 'fr' | 'en') => void
  compacte?: boolean
}

function SelecteurLangue({
  langueActive,
  libelle,
  onChangerLangue,
  compacte = false,
}: SelecteurLangueProps) {
  return (
    <Stack
      gap={compacte ? 0 : 4}
      className={`language-picker${compacte ? ' language-picker-compacte' : ''}`}
    >
      {!compacte ? <Text className="language-picker-label">{libelle}</Text> : null}
      <SegmentedControl
        className="language-control"
        radius="xl"
        size={compacte ? 'xs' : 'sm'}
        value={langueActive}
        onChange={(valeur) => {
          onChangerLangue(valeur === 'en' ? 'en' : 'fr')
        }}
        aria-label={libelle}
        data={[
          { label: 'FR', value: 'fr' },
          { label: 'EN', value: 'en' },
        ]}
      />
    </Stack>
  )
}

export default SelecteurLangue
