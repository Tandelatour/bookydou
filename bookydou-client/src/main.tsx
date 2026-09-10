import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createTheme, MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'
import 'mantine-datatable/styles.css'
import './services/i18n'
import './styles/index.css'
import './styles/navigation.css'
import './styles/ecran-chargement.css'
import App from './App'
import { initialiserInstallationPwa } from './services/installationPwa'
import SuiviPerformanceVercel from './components/performance/SuiviPerformanceVercel'

type NavigateurPwa = Navigator & {
  standalone?: boolean
}

function actualiserModeAffichage() {
  const estMobile = window.matchMedia('(max-width: 48rem)').matches
  const estPwa = window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: fullscreen)').matches
    || (navigator as NavigateurPwa).standalone === true

  document.documentElement.dataset.modeAffichage = estPwa && estMobile
    ? 'pwa-mobile'
    : estMobile
      ? 'navigateur-mobile'
      : 'ordinateur'
}

function surveillerChangementMedia(requeteMedia: MediaQueryList) {
  requeteMedia.addEventListener('change', actualiserModeAffichage)
}

actualiserModeAffichage()
initialiserInstallationPwa()
surveillerChangementMedia(window.matchMedia('(max-width: 48rem)'))
surveillerChangementMedia(window.matchMedia('(display-mode: standalone)'))
surveillerChangementMedia(window.matchMedia('(display-mode: fullscreen)'))

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
  })
}

const theme = createTheme({
  primaryColor: 'forest',
  autoContrast: true,
  defaultRadius: 'md',
  fontFamily: '"Afacad", sans-serif',
  headings: {
    fontFamily: '"EB Garamond", serif',
    fontWeight: '400',
  },
  radius: {
    xs: '0.375rem',
    sm: '0.4375rem',
    md: '0.5625rem',
    lg: '0.75rem',
    xl: '0.875rem',
  },
  shadows: {
    xs: '0 6px 14px rgba(0, 0, 0, 0.12)',
    sm: '0 10px 20px rgba(0, 0, 0, 0.14)',
    md: '0 14px 28px rgba(0, 0, 0, 0.18)',
    lg: '0 18px 36px rgba(0, 0, 0, 0.22)',
    xl: '0 24px 44px rgba(0, 0, 0, 0.28)',
  },
  colors: {
    dark: [
      '#d9ded3',
      '#c6cfbc',
      '#aab59f',
      '#8d9b82',
      '#72806a',
      '#5b6856',
      '#465243',
      '#333d31',
      '#232a22',
      '#151915',
    ],
    forest: [
      '#eef4e8',
      '#dde8d2',
      '#c8dab6',
      '#b1cb98',
      '#9abc7d',
      '#8aad6a',
      '#7ea05a',
      '#6f8e4f',
      '#628044',
      '#557039',
    ],
    parchment: [
      '#faf7e8',
      '#f1eac5',
      '#e7db9e',
      '#ddcd79',
      '#d5c261',
      '#cdb954',
      '#c7b85a',
      '#a28e47',
      '#7b6a35',
      '#544825',
    ],
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <App />
      <SuiviPerformanceVercel />
    </MantineProvider>
  </StrictMode>,
)
