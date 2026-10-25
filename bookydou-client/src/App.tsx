import BandeauMiseAJourPwa from './components/pwa/BandeauMiseAJourPwa'
import { SessionUtilisateurProvider } from './hooks/useSessionUtilisateur'
import RouteurApp from './routes/RouteurApp'
import { useEffect } from 'react'
import { useCouleurBarreNavigateur } from './hooks/useCouleurBarreNavigateur'
import { DELAI_MAXIMUM_ECRAN_DEMARRAGE_MS, retirerEcranDemarrage } from './utils/ecranDemarrage'

function App() {
  useCouleurBarreNavigateur()

  useEffect(() => {
    // Filet de sécurité : un réseau très lent ne doit pas bloquer le site.
    const minuteur = window.setTimeout(retirerEcranDemarrage, DELAI_MAXIMUM_ECRAN_DEMARRAGE_MS)
    return () => window.clearTimeout(minuteur)
  }, [])

  return (
    <SessionUtilisateurProvider>
      <RouteurApp />
      <BandeauMiseAJourPwa />
    </SessionUtilisateurProvider>
  )
}

export default App
