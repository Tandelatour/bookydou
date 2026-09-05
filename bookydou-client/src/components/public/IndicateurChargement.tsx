import { Center, Loader } from '@mantine/core'

type IndicateurChargementProps = {
  hauteurMinimale?: string
}

function IndicateurChargement({ hauteurMinimale = '8rem' }: IndicateurChargementProps) {
  return (
    <Center mih={hauteurMinimale} aria-label="Chargement en cours" role="status">
      <Loader color="forest" size="md" />
    </Center>
  )
}

export default IndicateurChargement
