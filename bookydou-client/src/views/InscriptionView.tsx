import { useTranslation } from 'react-i18next'
import FormulaireInscription from '../components/inscription/FormulaireInscription'
import BannierePagePublique from '../components/public/BannierePagePublique'
import '../styles/page-publique.css'
import MainView from './MainView'

function InscriptionView() {
  const { t } = useTranslation()

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          titre={t('header.signUp')}
        />
      }
      tailleContenu="xl"
      classeContenu="page-publique-main"
    >
      <div className="inscription-contenu-simple">
        <FormulaireInscription />
      </div>
    </MainView>
  )
}

export default InscriptionView
