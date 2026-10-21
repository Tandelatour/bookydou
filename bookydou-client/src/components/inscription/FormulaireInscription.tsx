import { Alert, Button, Checkbox, Divider, PasswordInput, Stack, TextInput } from '@mantine/core'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { InscriptionUtilisateurDto } from '../../dto/utilisateurs/InscriptionUtilisateurDto'
import { useSessionUtilisateur } from '../../hooks/useSessionUtilisateur'
import { ErreurAuthentificationApi, connecterAvecGoogle, inscrireAvecFirebase } from '../../services/authentification'
import { traduireErreurAuthentificationExterne } from '../../utils/messageErreurAuthentificationExterne'
import BoutonsConnexionExterne from '../connexion/BoutonsConnexionExterne'
import {
  emailEstValide,
  loginEstValide,
  motDePasseEstValide,
} from '../../utils/validationInscription'

type ChampInscription = keyof InscriptionUtilisateurDto
type ErreursFormulaireInscription = Partial<Record<ChampInscription, string>>

const valeursInitiales: InscriptionUtilisateurDto = {
  email: '',
  login: '',
  motDePasse: '',
  confirmerMotDePasse: '',
}

function FormulaireInscription() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { definirUtilisateurConnecte } = useSessionUtilisateur()
  const [valeursFormulaire, setValeursFormulaire] =
    useState<InscriptionUtilisateurDto>(valeursInitiales)
  const [erreursFormulaire, setErreursFormulaire] =
    useState<ErreursFormulaireInscription>({})
  const [messageErreurGlobal, setMessageErreurGlobal] = useState<string | null>(null)
  const [estEnCoursSoumission, setEstEnCoursSoumission] = useState(false)
  const [seSouvenirDeMoi, setSeSouvenirDeMoi] = useState(true)

  const mettreAJourErreurChamp = (champ: ChampInscription, message?: string) => {
    setErreursFormulaire((precedentes) => {
      const prochaines = { ...precedentes }

      if (message) {
        prochaines[champ] = message
      }
      else {
        delete prochaines[champ]
      }

      return prochaines
    })
  }

  const determinerErreurChamp = (
    champ: ChampInscription,
    valeurs: InscriptionUtilisateurDto,
  ): string | undefined => {
    const email = valeurs.email.trim()
    const login = valeurs.login.trim()
    const motDePasse = valeurs.motDePasse
    const confirmerMotDePasse = valeurs.confirmerMotDePasse

    switch (champ) {
      case 'email':
        if (email.length === 0) {
          return t('signUp.form.errors.emailRequired')
        }

        if (!emailEstValide(email)) {
          return t('signUp.form.errors.emailInvalid')
        }

        return undefined
      case 'login':
        if (login.length === 0) {
          return t('signUp.form.errors.loginRequired')
        }

        if (login.length < 3 || login.length > 50) {
          return t('signUp.form.errors.loginLength')
        }

        if (!loginEstValide(login)) {
          return t('signUp.form.errors.loginInvalid')
        }

        return undefined
      case 'motDePasse':
        if (motDePasse.length === 0) {
          return t('signUp.form.errors.passwordRequired')
        }

        if (!motDePasseEstValide(motDePasse)) {
          return t('signUp.form.errors.passwordLength')
        }

        return undefined
      case 'confirmerMotDePasse':
        if (confirmerMotDePasse.length === 0) {
          return t('signUp.form.errors.passwordConfirmRequired')
        }

        if (confirmerMotDePasse !== motDePasse) {
          return t('signUp.form.errors.passwordConfirmMismatch')
        }

        return undefined
    }
  }

  const validerFormulaire = (valeurs: InscriptionUtilisateurDto): ErreursFormulaireInscription => {
    const prochainesErreurs: ErreursFormulaireInscription = {}
    const champs: ChampInscription[] = ['email', 'login', 'motDePasse', 'confirmerMotDePasse']

    for (const champ of champs) {
      const message = determinerErreurChamp(champ, valeurs)

      if (message) {
        prochainesErreurs[champ] = message
      }
    }

    return prochainesErreurs
  }

  const gererChangementChamp = (champ: ChampInscription, valeur: string) => {
    setValeursFormulaire((precedentes) => ({
      ...precedentes,
      [champ]: valeur,
    }))

    setMessageErreurGlobal(null)
    mettreAJourErreurChamp(champ)
  }

  const gererPerteFocus = (champ: ChampInscription) => {
    mettreAJourErreurChamp(champ, determinerErreurChamp(champ, valeursFormulaire))
  }

  const soumettreFormulaire = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const valeursNettoyees: InscriptionUtilisateurDto = {
      ...valeursFormulaire,
      email: valeursFormulaire.email.trim(),
      login: valeursFormulaire.login.trim(),
    }

    const erreursLocales = validerFormulaire(valeursNettoyees)

    setErreursFormulaire(erreursLocales)

    if (Object.keys(erreursLocales).length > 0) {
      setMessageErreurGlobal(t('signUp.form.errors.fixFields'))
      return
    }

    setEstEnCoursSoumission(true)
    setMessageErreurGlobal(null)

    try {
      const utilisateur = await inscrireAvecFirebase(
        valeursNettoyees.email,
        valeursNettoyees.motDePasse,
        valeursNettoyees.login,
        seSouvenirDeMoi,
      )

      definirUtilisateurConnecte(utilisateur)
      void navigate('/accueil-utilisateur', { replace: true })
    }
    catch (erreur) {
      if (erreur instanceof ErreurAuthentificationApi) {
        setMessageErreurGlobal(erreur.message)
      }
      else {
        setMessageErreurGlobal(t('signUp.form.errors.unexpected'))
      }
    }
    finally {
      setEstEnCoursSoumission(false)
    }
  }

  return (
    <form onSubmit={soumettreFormulaire} noValidate>
      <Stack gap="md" className="inscription-formulaire inscription-formulaire-simple">
        <TextInput
          label={t('signUp.form.fields.email.label')}
          placeholder={t('signUp.form.fields.email.placeholder')}
          value={valeursFormulaire.email}
          onChange={(event) => {
            gererChangementChamp('email', event.currentTarget.value)
          }}
          onBlur={() => {
            gererPerteFocus('email')
          }}
          error={erreursFormulaire.email}
          radius="xl"
          size="md"
          type="email"
          autoComplete="email"
          required
        />

        <TextInput
          label={t('signUp.form.fields.login.label')}
          placeholder={t('signUp.form.fields.login.placeholder')}
          value={valeursFormulaire.login}
          onChange={(event) => {
            gererChangementChamp('login', event.currentTarget.value)
          }}
          onBlur={() => {
            gererPerteFocus('login')
          }}
          error={erreursFormulaire.login}
          radius="xl"
          size="md"
          autoComplete="username"
          required
        />

        <PasswordInput
          label={t('signUp.form.fields.password.label')}
          placeholder={t('signUp.form.fields.password.placeholder')}
          value={valeursFormulaire.motDePasse}
          onChange={(event) => {
            gererChangementChamp('motDePasse', event.currentTarget.value)
          }}
          onBlur={() => {
            gererPerteFocus('motDePasse')
          }}
          error={erreursFormulaire.motDePasse}
          radius="xl"
          size="md"
          autoComplete="new-password"
          required
        />

        <PasswordInput
          label={t('signUp.form.fields.passwordConfirm.label')}
          placeholder={t('signUp.form.fields.passwordConfirm.placeholder')}
          value={valeursFormulaire.confirmerMotDePasse}
          onChange={(event) => {
            gererChangementChamp('confirmerMotDePasse', event.currentTarget.value)
          }}
          onBlur={() => {
            gererPerteFocus('confirmerMotDePasse')
          }}
          error={erreursFormulaire.confirmerMotDePasse}
          radius="xl"
          size="md"
          autoComplete="new-password"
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

        <Button
          type="submit"
          radius="xl"
          color="forest"
          size="md"
          loading={estEnCoursSoumission}
          leftSection={
            estEnCoursSoumission ? <LoaderCircle size={18} aria-hidden="true" /> : undefined
          }
        >
          {t('signUp.form.submit')}
        </Button>

        <Divider label={t('authExternal.separator')} labelPosition="center" />

        <Checkbox
          label={t('signIn.form.rememberMe')}
          checked={seSouvenirDeMoi}
          onChange={(event) => {
            setSeSouvenirDeMoi(event.currentTarget.checked)
          }}
        />

        <BoutonsConnexionExterne
          texteGoogle={t('authExternal.google')}
          onConnexionGoogle={async () => {
            const utilisateur = await connecterAvecGoogle(seSouvenirDeMoi)
            definirUtilisateurConnecte(utilisateur)
            void navigate('/accueil-utilisateur', { replace: true })
          }}
        />
      </Stack>
    </form>
  )
}

export default FormulaireInscription
