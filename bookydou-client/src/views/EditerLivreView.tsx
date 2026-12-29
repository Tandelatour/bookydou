import { Alert, Paper } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import FormulaireEditionLivre from '../components/livres/FormulaireEditionLivre'
import EnteteFormulaireMobile from '../components/navigation/EnteteFormulaireMobile'
import BannierePagePublique from '../components/public/BannierePagePublique'
import IndicateurChargement from '../components/public/IndicateurChargement'
import ModalSortieSansEnregistrer from '../components/public/ModalSortieSansEnregistrer'
import { useAffichageMobile } from '../hooks/useAffichageMobile'
import { useConfirmationSortie } from '../hooks/useConfirmationSortie'
import { useEditionLivre } from '../hooks/useEditionLivre'
import '../styles/espace-utilisateur.css'
import '../styles/fiche-livre.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function EditerLivreView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { livreId } = useParams()
  const [searchParams] = useSearchParams()
  const estAffichageMobile = useAffichageMobile()
  const collectionId = Number(searchParams.get('collectionId')) || null
  const lienFiche = `/livres/${livreId}${collectionId ? `?collectionId=${collectionId}` : ''}`
  const edition = useEditionLivre(Number(livreId), collectionId)
  const sortie = useConfirmationSortie(edition.modificationsEnAttente)

  async function enregistrer() {
    if (!await edition.enregistrer()) return
    sortie.autoriserSortie()
    void navigate(lienFiche, { replace: true })
  }

  return (
    <MainView
      banniere={estAffichageMobile ? null : (
        <BannierePagePublique
          sansCadre
          titre={t('bookEdit.title')}
          description={t('bookEdit.description')}
        />
      )}
      tailleContenu="lg"
      classeContenu="page-publique-main formulaire-main"
      contenuEnteteMobile={estAffichageMobile ? <EnteteFormulaireMobile titre={t('bookEdit.title')} lienRetour={lienFiche} /> : null}
    >
      <Paper className="espace-utilisateur-carte espace-utilisateur-carte-form" radius="xl" p="xl">
        {edition.chargement ? <IndicateurChargement /> : !edition.ficheModifiable ? (
          <Alert color="gray" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {t('bookDetail.notEditable')}
          </Alert>
        ) : (
          <FormulaireEditionLivre livreId={Number(livreId)} edition={edition} onEnregistrer={() => void enregistrer()} />
        )}
      </Paper>
      <ModalSortieSansEnregistrer ouverte={sortie.confirmationOuverte} onQuitter={sortie.quitter} onRester={sortie.rester} />
    </MainView>
  )
}

export default EditerLivreView
