import { useComputedColorScheme } from '@mantine/core'
import { useEffect } from 'react'

// Reprend la couleur `--nav-bg` de chaque thème pour la barre d'état du téléphone.
const couleursBarreNavigateur = {
  light: '#cfcf5a',
  dark: '#17332d',
} as const

export function useCouleurBarreNavigateur() {
  const themeActif = useComputedColorScheme('light')

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', couleursBarreNavigateur[themeActif])
  }, [themeActif])
}
