import { SessionUtilisateurProvider } from './hooks/useSessionUtilisateur'
import RouteurApp from './routes/RouteurApp'

function App() {
  return (
    <SessionUtilisateurProvider>
      <RouteurApp />
    </SessionUtilisateurProvider>
  )
}

export default App
