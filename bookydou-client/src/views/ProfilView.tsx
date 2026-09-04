import { Alert, Stack, Text, Title } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import ModalRecadrageImageProfil from '../components/profil/ModalRecadrageImageProfil'
import EcranChargement, { DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS } from '../components/public/EcranChargement'
import VueEditionProfil from '../components/profil/VueEditionProfil'
import VueLectureProfil from '../components/profil/VueLectureProfil'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import type {
  ChangerMotDePasseUtilisateurDto,
  ModifierUtilisateurDto,
  UtilisateurDto,
} from '../dto/utilisateurs/ProfilUtilisateurDto'
import {
  ErreurUtilisateursApi,
  changerMotDePasseUtilisateur,
  mettreAJourProfilUtilisateur,
  recupererProfilUtilisateur,
  supprimerCompteUtilisateur,
  televerserImageProfilUtilisateur,
} from '../services/utilisateurs'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

const valeursProfilInitiales: ModifierUtilisateurDto = {
  email: '',
  login: '',
  nom: '',
  prenom: '',
}

const valeursMotDePasseInitiales: ChangerMotDePasseUtilisateurDto = {
  motDePasseActuel: '',
  nouveauMotDePasse: '',
  confirmerNouveauMotDePasse: '',
}

type ModeAffichageProfil = 'lecture' | 'edition'

function ProfilView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { actualiserUtilisateurConnecte, definirUtilisateurConnecte } = useSessionUtilisateur()
  const [modeAffichage, setModeAffichage] = useState<ModeAffichageProfil>('lecture')
  const [profil, setProfil] = useState<UtilisateurDto | null>(null)
  const [valeursProfil, setValeursProfil] = useState<ModifierUtilisateurDto>(valeursProfilInitiales)
  const [valeursMotDePasse, setValeursMotDePasse] = useState<ChangerMotDePasseUtilisateurDto>(
    valeursMotDePasseInitiales,
  )
  const [estModalRecadrageOuverte, setEstModalRecadrageOuverte] = useState(false)
  const [fichierSourceImageProfil, setFichierSourceImageProfil] = useState<File | null>(null)
  const [fichierImageProfil, setFichierImageProfil] = useState<File | null>(null)
  const [urlSourceImageProfil, setUrlSourceImageProfil] = useState<string | null>(null)
  const [apercuImageProfilUrl, setApercuImageProfilUrl] = useState<string | null>(null)
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [messageSuccesProfil, setMessageSuccesProfil] = useState<string | null>(null)
  const [messageSuccesMotDePasse, setMessageSuccesMotDePasse] = useState<string | null>(null)
  const [estEnCoursProfil, setEstEnCoursProfil] = useState(false)
  const [estEnCoursMotDePasse, setEstEnCoursMotDePasse] = useState(false)
  const [estEnCoursSuppression, setEstEnCoursSuppression] = useState(false)

  useEffect(() => {
    async function chargerProfil() {
      setChargement(true)
      setMessageErreur(null)

      try {
        const profilCharge = await recupererProfilUtilisateur()
        setProfil(profilCharge)
        setValeursProfil(construireValeursProfil(profilCharge))
      }
      catch (erreur) {
        if (erreur instanceof ErreurUtilisateursApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurUtilisateursApi
            ? erreur.message
            : t('profile.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerProfil()
  }, [actualiserUtilisateurConnecte, t])

  useEffect(() => {
    if (!fichierSourceImageProfil) {
      setUrlSourceImageProfil(null)
      return
    }

    const urlTemporaire = URL.createObjectURL(fichierSourceImageProfil)
    setUrlSourceImageProfil(urlTemporaire)

    return () => {
      URL.revokeObjectURL(urlTemporaire)
    }
  }, [fichierSourceImageProfil])

  useEffect(() => {
    if (!fichierImageProfil) {
      setApercuImageProfilUrl(null)
      return
    }

    const urlTemporaire = URL.createObjectURL(fichierImageProfil)
    setApercuImageProfilUrl(urlTemporaire)

    return () => {
      URL.revokeObjectURL(urlTemporaire)
    }
  }, [fichierImageProfil])

  async function soumettreProfil(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEstEnCoursProfil(true)
    setMessageSuccesProfil(null)
    setMessageErreur(null)

    try {
      let profilMisAJour = await mettreAJourProfilUtilisateur({
        email: valeursProfil.email.trim(),
        login: valeursProfil.login.trim(),
        nom: valeursProfil.nom.trim(),
        prenom: valeursProfil.prenom.trim(),
      })

      appliquerProfil(profilMisAJour)

      if (fichierImageProfil) {
        profilMisAJour = await televerserImageProfilUtilisateur(fichierImageProfil)
        appliquerProfil(profilMisAJour)
      }

      reinitialiserImageProfilTemporaire()
      setMessageSuccesProfil(t('profile.profileUpdated'))
      setModeAffichage('lecture')
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurUtilisateursApi
          ? erreur.message
          : t('profile.updateError'),
      )
    }
    finally {
      setEstEnCoursProfil(false)
    }
  }

  async function soumettreMotDePasse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEstEnCoursMotDePasse(true)
    setMessageSuccesMotDePasse(null)
    setMessageErreur(null)

    try {
      await changerMotDePasseUtilisateur(valeursMotDePasse)
      setValeursMotDePasse(valeursMotDePasseInitiales)
      setMessageSuccesMotDePasse(t('profile.passwordUpdated'))
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurUtilisateursApi
          ? erreur.message
          : t('profile.passwordError'),
      )
    }
    finally {
      setEstEnCoursMotDePasse(false)
    }
  }

  async function supprimerCompte() {
    setEstEnCoursSuppression(true)
    setMessageErreur(null)

    try {
      await supprimerCompteUtilisateur()
      definirUtilisateurConnecte(null)
      void navigate('/', { replace: true })
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurUtilisateursApi
          ? erreur.message
          : t('profile.deleteError'),
      )
    }
    finally {
      setEstEnCoursSuppression(false)
    }
  }

  function ouvrirEditionProfil() {
    setMessageErreur(null)
    setMessageSuccesProfil(null)
    setMessageSuccesMotDePasse(null)
    reinitialiserImageProfilTemporaire()
    setModeAffichage('edition')
  }

  function annulerEditionProfil() {
    if (profil) {
      setValeursProfil(construireValeursProfil(profil))
    }

    reinitialiserImageProfilTemporaire()
    setValeursMotDePasse(valeursMotDePasseInitiales)
    setMessageErreur(null)
    setMessageSuccesProfil(null)
    setMessageSuccesMotDePasse(null)
    setModeAffichage('lecture')
  }

  function appliquerProfil(profilMisAJour: UtilisateurDto) {
    setProfil(profilMisAJour)
    setValeursProfil(construireValeursProfil(profilMisAJour))
    definirUtilisateurConnecte({
      utilisateurId: profilMisAJour.utilisateurId,
      email: profilMisAJour.email,
      login: profilMisAJour.login,
      imageProfilUrl: profilMisAJour.imageProfilUrl,
    })
  }

  function gererChangementImageProfil(fichier: File | null) {
    setMessageErreur(null)

    if (!fichier) {
      reinitialiserImageProfilTemporaire()
      return
    }

    setFichierSourceImageProfil(fichier)
    setEstModalRecadrageOuverte(true)
  }

  function annulerRecadrageImageProfil() {
    setFichierSourceImageProfil(null)
    setEstModalRecadrageOuverte(false)
  }

  function validerRecadrageImageProfil(fichierRecadre: File) {
    setFichierImageProfil(fichierRecadre)
    setFichierSourceImageProfil(null)
    setEstModalRecadrageOuverte(false)
  }

  function reinitialiserImageProfilTemporaire() {
    setEstModalRecadrageOuverte(false)
    setFichierSourceImageProfil(null)
    setFichierImageProfil(null)
  }

  const titrePage = modeAffichage === 'lecture'
    ? t('profile.title')
    : t('profile.editTitle')

  const imageProfilAffichee = apercuImageProfilUrl ?? profil?.imageProfilUrl ?? null
  const fichierImageSelectionne = fichierSourceImageProfil ?? fichierImageProfil

  return (
    <MainView
      tailleContenu="lg"
      classeContenu="page-publique-main"
    >
      <Stack className="espace-utilisateur-shell profil-page-shell" gap="lg">
        <Text className="profil-page-fil-ariane">{t('profile.eyebrow')} · {t('profile.title')}</Text>
        <Title order={1} className="espace-utilisateur-titre">
          {titrePage}
        </Title>
        <Text className="profil-page-description">{t('profile.description')}</Text>

        {chargement ? <EcranChargement delaiMs={DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS} /> : null}

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {!chargement && profil ? (
          modeAffichage === 'lecture' ? (
            <VueLectureProfil
              profil={profil}
              messageSuccesProfil={messageSuccesProfil}
              onModifier={ouvrirEditionProfil}
            />
          ) : (
            <VueEditionProfil
              estEnCoursMotDePasse={estEnCoursMotDePasse}
              estEnCoursProfil={estEnCoursProfil}
              estEnCoursSuppression={estEnCoursSuppression}
              fichierImageProfil={fichierImageSelectionne}
              imageProfilUrlAffichee={imageProfilAffichee}
              messageSuccesMotDePasse={messageSuccesMotDePasse}
              messageSuccesProfil={messageSuccesProfil}
              onAnnuler={annulerEditionProfil}
              onChangerChampMotDePasse={(champ, valeur) => {
                setValeursMotDePasse((precedentes) => ({ ...precedentes, [champ]: valeur }))
              }}
              onChangerChampProfil={(champ, valeur) => {
                setValeursProfil((precedentes) => ({ ...precedentes, [champ]: valeur }))
              }}
              onChangerImageProfil={gererChangementImageProfil}
              onSoumettreMotDePasse={soumettreMotDePasse}
              onSoumettreProfil={soumettreProfil}
              onSupprimerCompte={supprimerCompte}
              valeursMotDePasse={valeursMotDePasse}
              valeursProfil={valeursProfil}
            />
          )
        ) : null}
      </Stack>

      <ModalRecadrageImageProfil
        estOuverte={estModalRecadrageOuverte}
        imageSourceUrl={urlSourceImageProfil}
        nomFichierSource={fichierSourceImageProfil?.name ?? null}
        onAnnuler={annulerRecadrageImageProfil}
        onValider={validerRecadrageImageProfil}
      />
    </MainView>
  )
}

function construireValeursProfil(profil: UtilisateurDto): ModifierUtilisateurDto {
  return {
    email: profil.email,
    login: profil.login,
    nom: profil.nom ?? '',
    prenom: profil.prenom ?? '',
  }
}

export default ProfilView
