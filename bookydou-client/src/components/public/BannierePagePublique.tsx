import { Paper, Stack, Text, Title } from '@mantine/core'

type BannierePagePubliqueProps = {
  description?: string
  sansCadre?: boolean
  titre: string
}

function BannierePagePublique({
  description,
  sansCadre = false,
  titre,
}: BannierePagePubliqueProps) {
  return (
    <Paper
      className={`page-publique-banniere${sansCadre ? ' page-publique-banniere-sans-cadre' : ''}`}
      radius="xl"
      shadow={sansCadre ? undefined : 'sm'}
      withBorder={false}
    >
      <Stack gap="md" align="center" className="page-publique-banniere-contenu">
        <Title order={1} className="page-publique-titre">
          {titre}
        </Title>
        {description ? <Text className="page-publique-description">{description}</Text> : null}
      </Stack>
    </Paper>
  )
}

export default BannierePagePublique
