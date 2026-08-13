import { useTranslation } from 'react-i18next'
import PageEditorialePublique from '../components/public/PageEditorialePublique'
import BannierePagePublique from '../components/public/BannierePagePublique'
import '../styles/page-publique.css'
import MainView from './MainView'

function AProposView() {
  const { t } = useTranslation()

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          titre={t('aboutCreator.title')}
        />
      }
      tailleContenu="xl"
      classeContenu="page-publique-main page-editoriale-main"
    >
      <PageEditorialePublique
        cleTraduction="aboutCreator"
        imagePosition="gauche"
        varianteVisuelle="createur"
      />
    </MainView>
  )
}

export default AProposView
