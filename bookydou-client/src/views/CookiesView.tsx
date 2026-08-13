import { useTranslation } from 'react-i18next'
import PageInformationPublique from '../components/public/PageInformationPublique'
import BannierePagePublique from '../components/public/BannierePagePublique'
import '../styles/page-publique.css'
import MainView from './MainView'

function CookiesView() {
  const { t } = useTranslation()

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          surTitre={t('legalPages.eyebrow')}
          titre={t('cookies.title')}
          description={t('cookies.description')}
        />
      }
      tailleContenu="lg"
      classeContenu="page-publique-main page-information-main"
    >
      <PageInformationPublique cleTraduction="cookies" />
    </MainView>
  )
}

export default CookiesView
