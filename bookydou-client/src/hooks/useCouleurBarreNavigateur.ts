import { useComputedColorScheme } from '@mantine/core'
import { useEffect } from 'react'
import { useAffichageMobile } from './useAffichageMobile'

// Reprend la couleur `--nav-bg` de chaque thème pour la barre d'état du téléphone.
const couleursBarreNavigateur = {
  light: '#cfcf5a',
  dark: '#17332d',
} as const

// Sur téléphone, l'en-tête se fond dans la page (`--nav-bg` de la section mobile de index.css).
const couleursBarreTelephone = {
  light: '#f8f8f0',
  dark: '#101918',
} as const

export function useCouleurBarreNavigateur() {
  const themeActif = useComputedColorScheme('light')

  const estAffichageMobile = useAffichageMobile()
  const couleurs = estAffichageMobile ? couleursBarreTelephone : couleursBarreNavigateur

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', couleurs[themeActif])
  }, [couleurs, themeActif])
}
