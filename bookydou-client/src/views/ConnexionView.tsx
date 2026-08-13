import { Title } from '@mantine/core'
import FormulaireConnexion from '../components/connexion/FormulaireConnexion'
import { useTranslation } from 'react-i18next'
import '../styles/page-publique.css'
import MainView from './MainView'

function ConnexionView() {
  const { t } = useTranslation()

  return (
    <MainView
      tailleContenu="xl"
      classeContenu="page-publique-main connexion-page-main"
    >
      <div className="connexion-page-grille">
        <div className="connexion-page-image" aria-hidden="true" />

        <div className="inscription-contenu-simple connexion-page-formulaire">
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
