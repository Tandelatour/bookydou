import { Button, Stack } from '@mantine/core'
import {
  construireUrlAuthentificationExterne,
  type FournisseurAuthentificationExterne,
} from '../../services/authentification'

type BoutonsConnexionExterneProps = {
  retour: '/connexion' | '/inscription'
  seSouvenirDeMoi: boolean
  texteGoogle: string
}

function BoutonsConnexionExterne({
  retour,
  seSouvenirDeMoi,
  texteGoogle,
}: BoutonsConnexionExterneProps) {
  const ouvrirConnexionExterne = (fournisseur: FournisseurAuthentificationExterne) => {
    window.location.assign(
      construireUrlAuthentificationExterne(fournisseur, seSouvenirDeMoi, retour),
    )
  }

  return (
    <Stack gap="sm">
      <Button
        type="button"
        radius="xl"
        size="md"
        variant="default"
        onClick={() => {
          ouvrirConnexionExterne('google')
        }}
      >
        {texteGoogle}
      </Button>

    </Stack>
  )
}

export default BoutonsConnexionExterne
