import { useMediaQuery } from '@mantine/hooks'

// La largeur est lue dès le premier rendu : sur téléphone, la vue ordinateur n'est jamais affichée un instant.
export function useAffichageMobile(): boolean {
  return useMediaQuery('(max-width: 48rem)', false, { getInitialValueInEffect: false })
}
