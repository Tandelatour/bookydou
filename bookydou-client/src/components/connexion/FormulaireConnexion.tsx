import { Alert, Button, Checkbox, Divider, PasswordInput, Stack, TextInput } from '@mantine/core'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { ConnexionUtilisateurDto } from '../../dto/utilisateurs/ConnexionUtilisateurDto'
import { useSessionUtilisateur } from '../../hooks/useSessionUtilisateur'
import {
  ErreurAuthentificationApi,
  connecterUtilisateur,
} from '../../services/authentification'
import { traduireErreurAuthentificationExterne } from '../../utils/messageErreurAuthentificationExterne'
import BoutonsConnexionExterne from './BoutonsConnexionExterne'
import EcranChargement, { DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS } from '../public/EcranChargement'

type ErreursFormulaireConnexion = Partial<Record<keyof ConnexionUtilisateurDto, string>>

const valeursInitiales: ConnexionUtilisateurDto = {
  loginOuEmail: '',
  motDePasse: '',
  seSouvenirDeMoi: true,
}

function FormulaireConnexion() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { definirUtilisateurConnecte } = useSessionUtilisateur()
  const [valeursFormulaire, setValeursFormulaire] =
    useState<ConnexionUtilisateurDto>(valeursInitiales)
  const [erreursFormulaire, setErreursFormulaire] =
    useState<ErreursFormulaireConnexion>({})
  const [messageErreurGlobal, setMessageErreurGlobal] = useState<string | null>(null)
  const [estEnCoursConnexion, setEstEnCoursConnexion] = useState(false)

  const mettreAJourChamp = (
    champ: keyof ConnexionUtilisateurDto,
    valeur: string | boolean,
  ) => {
    setValeursFormulaire((precedentes) => ({
      ...precedentes,
      [champ]: valeur,
    }))

    setMessageErreurGlobal(null)
    setErreursFormulaire((precedentes) => ({
      ...precedentes,
      [champ]: undefined,
    }))
  }

  const valider = () => {
    const prochainesErreurs: ErreursFormulaireConnexion = {}

    if (valeursFormulaire.loginOuEmail.trim().length === 0) {
      prochainesErreurs.loginOuEmail = t('signIn.form.errors.loginRequired')
    }

    if (valeursFormulaire.motDePasse.length === 0) {
      prochainesErreurs.motDePasse = t('signIn.form.errors.passwordRequired')
    }

    return prochainesErreurs
  }

  const soumettreFormulaire = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const erreursLocales = valider()
    setErreursFormulaire(erreursLocales)

    if (Object.keys(erreursLocales).length > 0) {
      setMessageErreurGlobal(t('signIn.form.errors.fixFields'))
      return
    }

    setEstEnCoursConnexion(true)
    setMessageErreurGlobal(null)

    try {
      const utilisateur = await connecterUtilisateur({
        loginOuEmail: valeursFormulaire.loginOuEmail.trim(),
        motDePasse: valeursFormulaire.motDePasse,
        seSouvenirDeMoi: valeursFormulaire.seSouvenirDeMoi,
      })

      definirUtilisateurConnecte(utilisateur)
      void navigate('/accueil-utilisateur', { replace: true })
    }
    catch (erreur) {
      if (erreur instanceof ErreurAuthentificationApi) {
        setMessageErreurGlobal(erreur.message)
      }
      else {
        setMessageErreurGlobal(t('signIn.form.errors.unexpected'))
      }
    }
    finally {
      setEstEnCoursConnexion(false)
    }
  }

  if (estEnCoursConnexion) {
    return <EcranChargement delaiMs={DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS} />
  }

  return (
    <form onSubmit={soumettreFormulaire} noValidate>
      <Stack gap="md" className="connexion-formulaire-simple">
        <TextInput
          label={t('signIn.form.fields.login.label')}
          placeholder={t('signIn.form.fields.login.placeholder')}
          value={valeursFormulaire.loginOuEmail}
          onChange={(event) => {
            mettreAJourChamp('loginOuEmail', event.currentTarget.value)
          }}
          error={erreursFormulaire.loginOuEmail}
          radius="xl"
          size="md"
          autoComplete="username"
          required
        />

        <PasswordInput
          label={t('signIn.form.fields.password.label')}
          placeholder={t('signIn.form.fields.password.placeholder')}
          value={valeursFormulaire.motDePasse}
          onChange={(event) => {
            mettreAJourChamp('motDePasse', event.currentTarget.value)
          }}
          error={erreursFormulaire.motDePasse}
          radius="xl"
          size="md"
          autoComplete="current-password"
          required
        />

        {traduireErreurAuthentificationExterne(
          t,
          searchParams.get('erreurAuthentification'),
        ) ? (
          <Alert
            color="red"
            icon={<CircleAlert size={18} aria-hidden="true" />}
            radius="xl"
            variant="light"
          >
            {traduireErreurAuthentificationExterne(
              t,
              searchParams.get('erreurAuthentification'),
            )}
          </Alert>
        ) : null}

        {messageErreurGlobal ? (
          <Alert
            color="red"
            icon={<CircleAlert size={18} aria-hidden="true" />}
            radius="xl"
            variant="light"
          >
            {messageErreurGlobal}
          </Alert>
        ) : null}

        <Checkbox
          label={t('signIn.form.rememberMe')}
          checked={valeursFormulaire.seSouvenirDeMoi}
          onChange={(event) => {
            mettreAJourChamp('seSouvenirDeMoi', event.currentTarget.checked)
          }}
        />

        <Button
          type="submit"
          radius="xl"
          color="forest"
          size="md"
          loading={estEnCoursConnexion}
          leftSection={
            estEnCoursConnexion ? <LoaderCircle size={18} aria-hidden="true" /> : undefined
          }
        >
          {t('header.signIn')}
        </Button>

        <Divider label={t('authExternal.separator')} labelPosition="center" />

        <BoutonsConnexionExterne
          retour="/connexion"
          seSouvenirDeMoi={valeursFormulaire.seSouvenirDeMoi}
          texteGoogle={t('authExternal.google')}
        />
      </Stack>
    </form>
  )
}

export default FormulaireConnexion
