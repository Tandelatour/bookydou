import { Alert, Button, Paper, Stack, Textarea, TextInput, Title } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import EnteteFormulaireMobile from '../components/navigation/EnteteFormulaireMobile'
import BannierePagePublique from '../components/public/BannierePagePublique'
import ModalSortieSansEnregistrer from '../components/public/ModalSortieSansEnregistrer'
import type { CreerCollectionDto } from '../dto/collections/CollectionDto'
import { useAffichageMobile } from '../hooks/useAffichageMobile'
import { useConfirmationSortie } from '../hooks/useConfirmationSortie'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import IndicateurChargement from '../components/public/IndicateurChargement'
import {
  ErreurCollectionsApi,
  creerCollection,
  modifierCollection,
  recupererCollection,
} from '../services/collections'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function FormulaireCollectionView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { collectionId } = useParams()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [valeurs, setValeurs] = useState<CreerCollectionDto>(() => ({
    nom: collectionId ? '' : t('collectionForm.defaultName'),
    description: '',
  }))
  const [chargement, setChargement] = useState(Boolean(collectionId))
  const [estEnCoursSoumission, setEstEnCoursSoumission] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  const [valeursEnregistrees, setValeursEnregistrees] = useState(valeurs)
  const estAffichageMobile = useAffichageMobile()
  const sortie = useConfirmationSortie(valeurs.nom !== valeursEnregistrees.nom || valeurs.description !== valeursEnregistrees.description)

  const modeEdition = Boolean(collectionId)

  useEffect(() => {
    if (!collectionId) {
      return
    }

    async function chargerCollection() {
      setChargement(true)
      setMessageErreur(null)

      try {
        const collection = await recupererCollection(Number(collectionId))
        const valeursChargees = { nom: collection.nom, description: collection.description ?? '' }
        setValeurs(valeursChargees)
        setValeursEnregistrees(valeursChargees)
      }
      catch (erreur) {
        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurCollectionsApi
            ? erreur.message
            : t('collectionForm.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerCollection()
  }, [actualiserUtilisateurConnecte, collectionId, t])

  async function soumettre(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEstEnCoursSoumission(true)
    setMessageErreur(null)

    try {
      const donnees = {
        nom: valeurs.nom.trim(),
        description: valeurs.description.trim(),
      }
      const collection = modeEdition && collectionId
        ? await modifierCollection(Number(collectionId), donnees)
        : await creerCollection(donnees)

      sortie.autoriserSortie()
      void navigate(`/collections/${collection.collectionId}`, { replace: true })
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionForm.saveError'),
      )
    }
    finally {
      setEstEnCoursSoumission(false)
    }
  }

  return (
    <MainView
      banniere={estAffichageMobile ? null : (
        <BannierePagePublique
          sansCadre
          titre={modeEdition ? t('collectionForm.editTitle') : t('collectionForm.createTitle')}
          description={modeEdition ? t('collectionForm.editDescription') : t('collectionForm.createDescription')}
        />
      )}
      tailleContenu="md"
      classeContenu="page-publique-main formulaire-main"
      contenuEnteteMobile={estAffichageMobile ? (
        <EnteteFormulaireMobile
          titre={modeEdition ? t('collectionForm.editTitle') : t('collectionForm.createTitle')}
          lienRetour={collectionId ? `/collections/${collectionId}` : '/collections/gestion'}
        />
      ) : null}
    >
      <Paper className="espace-utilisateur-carte espace-utilisateur-carte-form" radius="xl" p="xl">
        {chargement ? <IndicateurChargement /> : (
          <form onSubmit={soumettre} className="formulaire-fixe">
            <Stack gap="md">
              <Title order={2} className="espace-utilisateur-titre formulaire-titre-section">
                {t('collectionForm.sectionTitle')}
              </Title>
              <TextInput
                label={t('collectionForm.fields.nom')}
                value={valeurs.nom}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, nom: valeur }))
                }}
                radius="xl"
                required
              />
              <Textarea
                label={t('collectionForm.fields.description')}
                value={valeurs.description}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, description: valeur }))
                }}
                autosize
                minRows={5}
                maxRows={14}
                radius="xl"
              />
            </Stack>
            <div className="formulaire-fixe-actions">
              {messageErreur ? (
                <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
                  {messageErreur}
                </Alert>
              ) : null}
              <Button type="submit" radius="xl" color="forest" fullWidth loading={estEnCoursSoumission}>
                {modeEdition ? t('collectionForm.editAction') : t('collectionForm.createAction')}
              </Button>
            </div>
          </form>
        )}
      </Paper>
      <ModalSortieSansEnregistrer ouverte={sortie.confirmationOuverte} onQuitter={sortie.quitter} onRester={sortie.rester} />
    </MainView>
  )
}

export default FormulaireCollectionView
