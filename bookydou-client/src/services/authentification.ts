import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import { EN_TETE_JETON_ANTI_ROBOT, obtenirJetonAntiRobot } from './antiRobot'
import { authentificationFirebase } from './firebase'
import i18n from './i18n'
import { estCorpsErreurApi, envoyerRequeteApi, extraireMessageErreurApi, lireCorpsJson, type CorpsErreurApi } from './api'

export class ErreurAuthentificationApi extends Error {
  readonly codeStatut: number | null

  constructor(message: string, codeStatut: number | null = null) {
    super(message)
    this.name = 'ErreurAuthentificationApi'
    this.codeStatut = codeStatut
  }
}

async function definirPersistance(seSouvenirDeMoi: boolean) {
  await setPersistence(authentificationFirebase, seSouvenirDeMoi ? browserLocalPersistence : browserSessionPersistence)
}

async function lireUtilisateur(response: Response, messageParDefaut: string): Promise<UtilisateurConnecteDto> {
  const corps = await lireCorpsJson<UtilisateurConnecteDto | CorpsErreurApi>(response)
  if (response.ok && corps && 'utilisateurId' in corps) return corps
  throw new ErreurAuthentificationApi(extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, messageParDefaut), response.status)
}

async function construireEnTetesAntiRobot(): Promise<Record<string, string>> {
  try {
    const jeton = await obtenirJetonAntiRobot()
    return jeton ? { [EN_TETE_JETON_ANTI_ROBOT]: jeton } : {}
  }
  catch {
    throw new ErreurAuthentificationApi(i18n.t('signUp.form.errors.robotCheckFailed'))
  }
}

async function synchroniserUtilisateur(headers: Record<string, string> = {}): Promise<UtilisateurConnecteDto> {
  const response = await envoyerRequeteApi('/auth/synchroniser', { method: 'POST', headers })
  return lireUtilisateur(response, 'Connexion impossible pour le moment.')
}

export async function connecterUtilisateur(email: string, motDePasse: string, seSouvenirDeMoi: boolean): Promise<UtilisateurConnecteDto> {
  try {
    await definirPersistance(seSouvenirDeMoi)
    await signInWithEmailAndPassword(authentificationFirebase, email, motDePasse)
    try {
      return await recupererUtilisateurCourant()
    }
    catch (erreur) {
      // Identifiants valides mais compte Bookydou absent (inscription interrompue) : on le crée, comme avec Google.
      if (!(erreur instanceof ErreurAuthentificationApi) || erreur.codeStatut !== 401) throw erreur
      return await synchroniserUtilisateur(await construireEnTetesAntiRobot())
    }
  }
  catch (erreur) {
    if (erreur instanceof ErreurAuthentificationApi) throw erreur
    throw new ErreurAuthentificationApi('Identifiants incorrects.')
  }
}

export async function inscrireAvecFirebase(email: string, motDePasse: string, login: string, seSouvenirDeMoi: boolean): Promise<UtilisateurConnecteDto> {
  try {
    await definirPersistance(seSouvenirDeMoi)
    // Avant la création du compte : un contrôle raté ne laisse ainsi aucun compte à moitié créé.
    const enTetesAntiRobot = await construireEnTetesAntiRobot()
    const { user: compteCree } = await createUserWithEmailAndPassword(authentificationFirebase, email, motDePasse)
    const response = await envoyerRequeteApi('/auth/inscription', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...enTetesAntiRobot }, body: JSON.stringify({ login }),
    })
    if (response.status >= 400 && response.status < 500) {
      // Inscription refusée (login déjà pris, par exemple) : sans ce retrait, l'e-mail resterait
      // réservé et une nouvelle tentative échouerait toujours.
      await deleteUser(compteCree).catch(() => undefined)
    }
    return await lireUtilisateur(response, "L'inscription n'a pas pu être finalisée.")
  }
  catch (erreur) {
    if (erreur instanceof ErreurAuthentificationApi) throw erreur
    throw new ErreurAuthentificationApi("L'inscription n'a pas pu être finalisée.")
  }
}

export async function connecterAvecGoogle(seSouvenirDeMoi: boolean): Promise<UtilisateurConnecteDto> {
  try {
    await definirPersistance(seSouvenirDeMoi)
    await signInWithPopup(authentificationFirebase, new GoogleAuthProvider())
    return await synchroniserUtilisateur()
  }
  catch (erreur) {
    if (erreur instanceof ErreurAuthentificationApi) throw erreur
    throw new ErreurAuthentificationApi('Connexion Google impossible pour le moment.')
  }
}

export async function deconnecterUtilisateur(): Promise<void> {
  await signOut(authentificationFirebase)
}

// À appeler une fois le compte Bookydou supprimé : retire aussi l'identifiant de connexion.
export async function supprimerIdentifiantConnexion(): Promise<void> {
  const compte = authentificationFirebase.currentUser
  if (!compte) return

  try {
    await deleteUser(compte)
  }
  catch {
    // Firebase exige une connexion récente pour supprimer un identifiant : on ferme au moins la session.
    await signOut(authentificationFirebase)
  }
}

export async function recupererUtilisateurCourant(): Promise<UtilisateurConnecteDto> {
  const response = await envoyerRequeteApi('/auth/moi')
  return lireUtilisateur(response, 'Connexion requise.')
}

export function observerAuthentificationFirebase(callback: () => void) {
  return onAuthStateChanged(authentificationFirebase, callback)
}
