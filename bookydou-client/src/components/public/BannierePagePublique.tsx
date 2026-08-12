import { Paper, Stack, Text, Title } from '@mantine/core'

type BannierePagePubliqueProps = {
  description?: string
  sansCadre?: boolean
  surTitre?: string
  titre: string
}

function BannierePagePublique({
  description,
  sansCadre = false,
  surTitre,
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
        {surTitre ? <Text className="page-publique-sur-titre">{surTitre}</Text> : null}
        <Title order={1} className="page-publique-titre">
          {titre}
        </Title>
        {description ? <Text className="page-publique-description">{description}</Text> : null}
      </Stack>
    </Paper>
  )
}

export default BannierePagePublique
