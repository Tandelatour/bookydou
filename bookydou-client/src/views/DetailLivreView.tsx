import { Alert, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { ChevronLeft, CircleAlert, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import ModalAjoutLivresCollection from '../components/collections/ModalAjoutLivresCollection'
import ModalConfirmationCollection from '../components/collections/ModalConfirmationCollection'
import CouvertureFicheLivre from '../components/livres/CouvertureFicheLivre'
import InterrupteurLecture from '../components/livres/InterrupteurLecture'
import NoteLivre from '../components/livres/NoteLivre'
import PanneauActionsLivre from '../components/livres/PanneauActionsLivre'
import ResumeLivre from '../components/livres/ResumeLivre'
import IndicateurChargement from '../components/public/IndicateurChargement'
import { useFicheLivre } from '../hooks/useFicheLivre'
import { extraireAnneePublication } from '../utils/livres'
import '../styles/espace-utilisateur.css'
import '../styles/fiche-livre.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function DetailLivreView() {
  const { t } = useTranslation()
  const { livreId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const estAffichageMobile = useMediaQuery('(max-width: 48rem)') ?? false
  const collectionId = Number(searchParams.get('collectionId')) || null
  const fiche = useFicheLivre(Number(livreId), collectionId)
  const { livre, collection, lu } = fiche
  const [ajoutOuvert, setAjoutOuvert] = useState(false)
  const [ajoutEnCours, setAjoutEnCours] = useState(false)
  const [retraitOuvert, setRetraitOuvert] = useState(false)
  const [retraitEnCours, setRetraitEnCours] = useState(false)

  const lienRetour = collection ? `/collections/${collection.collectionId}` : '/collections/gestion'
  const collectionsCibles = fiche.collections.filter(element => element.collectionId !== collectionId && element.role !== 'Lecture')
  const peutRetirer = collection !== null && collection.role !== 'Lecture'
  const ficheModifiable = livre?.peutModifier !== false
  const annee = extraireAnneePublication(livre?.datePublication)
  const tome = livre?.tome ? t('bookDetail.tomeValue', { tome: livre.tome }) : null
  // Les champs vides ne sont jamais affichés.
  const ligneEdition = [livre?.editeur, livre?.editionNom, tome, annee].filter(Boolean).join(' · ')
  const details = livre ? [
    { libelle: t('bookDetail.publisher'), valeur: livre.editeur },
    { libelle: t('bookDetail.edition'), valeur: livre.editionNom },
    { libelle: t('bookDetail.tome'), valeur: livre.tome },
    { libelle: t('bookDetail.publication'), valeur: annee },
    { libelle: t('bookDetail.isbn'), valeur: livre.isbn },
  ].filter(detail => detail.valeur) : []

  async function confirmerRetrait() {
    setRetraitEnCours(true)
    const retire = await fiche.retirerDeLaCollection()
    setRetraitEnCours(false)
    setRetraitOuvert(false)
    if (retire) void navigate(lienRetour, { replace: true })
  }

  async function confirmerAjout(collectionIdCible: number) {
    setAjoutEnCours(true)
    if (await fiche.ajouterACollection(collectionIdCible)) setAjoutOuvert(false)
    setAjoutEnCours(false)
  }

  const lienRetourElement = (
    <Link to={lienRetour} className="fiche-livre-retour">
      <ChevronLeft size={22} aria-hidden="true" />
      <span>{collection?.nom ?? t('bookDetail.backToCollections')}</span>
    </Link>
  )
  const actions = livre ? (
    <PanneauActionsLivre
      estAffichageMobile={estAffichageMobile}
      lienModification={ficheModifiable ? `/livres/${livre.livreId}/modifier${collectionId ? `?collectionId=${collectionId}` : ''}` : null}
      nomCollection={collection?.nom ?? null}
      peutAjouter={collectionsCibles.length > 0}
      peutRetirer={peutRetirer}
      onAjouter={() => setAjoutOuvert(true)}
      onRetirer={() => setRetraitOuvert(true)}
    />
  ) : null
  const interrupteur = lu !== null ? <InterrupteurLecture lu={lu} onChange={valeur => void fiche.changerLecture(valeur)} /> : null
  const note = livre ? <NoteLivre note={livre.note} onNoter={valeur => void fiche.noter(valeur)} /> : null
  const resume = livre?.description ? <ResumeLivre description={livre.description} tronquer={estAffichageMobile} /> : null

  return (
    <MainView
      tailleContenu="lg"
      classeContenu="page-publique-main fiche-livre-main"
      contenuEnteteMobile={estAffichageMobile ? <>{lienRetourElement}{actions}</> : null}
    >
      <div className="fiche-livre">
        {fiche.chargement && !livre ? <IndicateurChargement /> : null}
        {fiche.messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light" withCloseButton onClose={fiche.effacerMessageErreur}>
            {fiche.messageErreur}
          </Alert>
        ) : null}
        {fiche.messageSucces ? (
          <Alert color="green" icon={<CircleCheck size={18} aria-hidden="true" />} radius="xl" variant="light" withCloseButton onClose={fiche.effacerMessageSucces}>
            {fiche.messageSucces}
          </Alert>
        ) : null}

        {livre && estAffichageMobile ? (
          <>
            <section className="fiche-livre-entete">
              <CouvertureFicheLivre livreId={livre.livreId} titre={livre.titre} auteur={livre.auteurTexte} imageUrl={livre.imageUrl} />
              <div className="fiche-livre-identite">
                <h1 className="fiche-livre-titre">{livre.titre}</h1>
                <p className="fiche-livre-auteur">{livre.auteurTexte}</p>
                {ligneEdition ? <p className="fiche-livre-edition">{ligneEdition}</p> : null}
                {livre.isbn ? <p className="fiche-livre-isbn">{t('bookDetail.isbnValue', { isbn: livre.isbn })}</p> : null}
                <div className="fiche-livre-note-mobile">{note}</div>
              </div>
            </section>
            {interrupteur}
            {resume}
          </>
        ) : null}

        {livre && !estAffichageMobile ? (
          <>
            <nav className="fiche-livre-fil" aria-label={t('bookDetail.backToCollections')}>
              {lienRetourElement}
            </nav>
            <div className="fiche-livre-grille">
              <aside className="fiche-livre-colonne-couverture">
                <CouvertureFicheLivre livreId={livre.livreId} titre={livre.titre} auteur={livre.auteurTexte} imageUrl={livre.imageUrl} />
                {interrupteur}
                <div className="fiche-livre-ligne-note">
                  <span className="fiche-livre-libelle">{t('bookDetail.myRating')}</span>
                  {note}
                </div>
              </aside>
              <div className="fiche-livre-colonne-infos">
                <div className="fiche-livre-entete-ordinateur">
                  <div className="fiche-livre-identite">
                    <h1 className="fiche-livre-titre">{livre.titre}</h1>
                    <p className="fiche-livre-auteur">{livre.auteurTexte}</p>
                  </div>
                  {actions}
                </div>
                {resume}
                {details.length > 0 ? (
                  <section className="fiche-livre-section">
                    <h2 className="fiche-livre-sous-titre">{t('bookDetail.details')}</h2>
                    <dl className="fiche-livre-details">
                      {details.map(detail => (
                        <div key={detail.libelle} className="fiche-livre-detail">
                          <dt>{detail.libelle}</dt>
                          <dd>{detail.valeur}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ) : null}
                {collection ? (
                  <div className="fiche-livre-collection">
                    <span className="fiche-livre-libelle">{t('bookDetail.inCollection')}</span>
                    <Link to={lienRetour} className="fiche-livre-pastille">{collection.nom}</Link>
                  </div>
                ) : null}
              </div>
            </div>
          </>
        ) : null}

        {livre && !ficheModifiable ? <Text size="sm" c="dimmed">{t('bookDetail.notEditable')}</Text> : null}
      </div>

      <ModalAjoutLivresCollection
        ouverte={ajoutOuvert}
        collectionIdCourante={collectionId ?? -1}
        collections={collectionsCibles}
        ajoutEnCours={ajoutEnCours}
        onFermer={() => setAjoutOuvert(false)}
        onConfirmer={confirmerAjout}
      />
      {livre && collection ? (
        <ModalConfirmationCollection
          ouverte={retraitOuvert}
          titre={t('bookDetail.removeTitle')}
          message={t('bookDetail.removeMessage', { titre: livre.titre, nom: collection.nom })}
          libelleConfirmation={t('bookDetail.removeConfirm')}
          actionEnCours={retraitEnCours}
          onFermer={() => setRetraitOuvert(false)}
          onConfirmer={() => void confirmerRetrait()}
        />
      ) : null}
    </MainView>
  )
}

export default DetailLivreView
