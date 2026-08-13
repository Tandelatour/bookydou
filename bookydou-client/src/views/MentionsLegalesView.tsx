import { useTranslation } from 'react-i18next'
import PageInformationPublique from '../components/public/PageInformationPublique'
import BannierePagePublique from '../components/public/BannierePagePublique'
import '../styles/page-publique.css'
import MainView from './MainView'

function MentionsLegalesView() {
  const { t } = useTranslation()

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          surTitre={t('legalPages.eyebrow')}
          titre={t('legalNotice.title')}
          description={t('legalNotice.description')}
        />
      }
      tailleContenu="lg"
      classeContenu="page-publique-main page-information-main"
    >
      <PageInformationPublique cleTraduction="legalNotice" />
    </MainView>
  )
}

export default MentionsLegalesView
