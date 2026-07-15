import FormulaireConnexion from '../components/connexion/FormulaireConnexion'
import { useTranslation } from 'react-i18next'
import BannierePagePublique from '../components/public/BannierePagePublique'
import '../styles/page-publique.css'
import MainView from './MainView'

function ConnexionView() {
  const { t } = useTranslation()

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          titre={t('header.signIn')}
        />
      }
      tailleContenu="md"
      classeContenu="page-publique-main"
    >
      <div className="inscription-contenu-simple">
        <FormulaireConnexion />
      </div>
    </MainView>
  )
}

export default ConnexionView
