import { Title } from '@mantine/core'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import FormulaireConnexion from '../components/connexion/FormulaireConnexion'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import EcranChargement from '../components/public/EcranChargement'
import '../styles/page-publique.css'
import MainView from './MainView'

function ConnexionView() {
  const { t } = useTranslation()
  const { sessionChargee, utilisateurConnecte } = useSessionUtilisateur()

  if (!sessionChargee) {
    return <EcranChargement delaiMs={0} />
  }

  if (utilisateurConnecte) {
    return <Navigate to="/accueil-utilisateur" replace />
  }

  return (
    <MainView
      tailleContenu="xl"
      classeContenu="page-publique-main connexion-page-main"
      classeShell="connexion-shell"
    >
      <div className="connexion-page-grille">
        <div className="connexion-page-image" aria-hidden="true" />

        <div className="inscription-contenu-simple connexion-page-formulaire">
          <img
            className="connexion-page-logo"
            src="/imageSite/LogoBookydouIcon.svg"
            alt="Bookydou"
          />
          <Title order={1} className="connexion-page-titre">
            {t('header.signIn')}
          </Title>
          <FormulaireConnexion />
        </div>
      </div>
    </MainView>
  )
}

export default ConnexionView
