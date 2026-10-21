import { Button, Stack } from '@mantine/core'
type BoutonsConnexionExterneProps = {
  texteGoogle: string
  onConnexionGoogle: () => Promise<void>
}

function BoutonsConnexionExterne({
  texteGoogle,
  onConnexionGoogle,
}: BoutonsConnexionExterneProps) {
  return (
    <Stack gap="sm">
      <Button
        type="button"
        radius="xl"
        size="md"
        variant="default"
        onClick={() => {
          void onConnexionGoogle()
        }}
      >
        {texteGoogle}
      </Button>

    </Stack>
  )
}

export default BoutonsConnexionExterne
