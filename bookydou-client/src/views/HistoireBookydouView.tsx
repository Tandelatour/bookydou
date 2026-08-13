import { useTranslation } from 'react-i18next'
import PageEditorialePublique from '../components/public/PageEditorialePublique'
import BannierePagePublique from '../components/public/BannierePagePublique'
import '../styles/page-publique.css'
import MainView from './MainView'

function HistoireBookydouView() {
  const { t } = useTranslation()

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          surTitre={t('editorialPages.eyebrow')}
          titre={t('bookydouStory.title')}
        />
      }
      tailleContenu="xl"
      classeContenu="page-publique-main page-editoriale-main"
    >
      <PageEditorialePublique
        cleTraduction="bookydouStory"
        imagePosition="droite"
        varianteVisuelle="bookydou"
      />
    </MainView>
  )
}

export default HistoireBookydouView
