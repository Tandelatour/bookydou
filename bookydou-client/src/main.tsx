import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createTheme, MantineProvider } from '@mantine/core'
import '@mantine/core/styles.css'
import './services/i18n'
import './styles/index.css'
import App from './App'

const theme = createTheme({
  primaryColor: 'forest',
  fontFamily: '"Marcellus", serif',
  headings: {
    fontFamily: '"EB Garamond", serif',
    fontWeight: '400',
  },
  colors: {
    forest: [
      '#edf3e8',
      '#dde8d2',
      '#c6d7b3',
      '#aec792',
      '#99b978',
      '#8caf66',
      '#83a55b',
      '#6f8f49',
      '#60803d',
      '#587a33',
    ],
    parchment: [
      '#fbfbef',
      '#f4f4d9',
      '#ececb9',
      '#e4e498',
      '#dddd7d',
      '#d8d86a',
      '#cfcf5a',
      '#a5a548',
      '#7b7b35',
      '#525223',
    ],
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <App />
    </MantineProvider>
  </StrictMode>,
)
