import { SessionUtilisateurProvider } from './hooks/useSessionUtilisateur'
import RouteurApp from './routes/RouteurApp'
import { useEffect } from 'react'

function App() {
  useEffect(() => {
    document.getElementById('ecran-demarrage-initial')?.remove()
  }, [])

  return (
    <SessionUtilisateurProvider>
      <RouteurApp />
    </SessionUtilisateurProvider>
  )
}

export default App
