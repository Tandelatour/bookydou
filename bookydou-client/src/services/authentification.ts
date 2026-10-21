import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import { authentificationFirebase } from './firebase'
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

export async function connecterUtilisateur(email: string, motDePasse: string, seSouvenirDeMoi: boolean): Promise<UtilisateurConnecteDto> {
  try {
    await definirPersistance(seSouvenirDeMoi)
    await signInWithEmailAndPassword(authentificationFirebase, email, motDePasse)
    return await recupererUtilisateurCourant()
  }
  catch (erreur) {
    if (erreur instanceof ErreurAuthentificationApi) throw erreur
    throw new ErreurAuthentificationApi('Identifiants incorrects.')
  }
}

export async function inscrireAvecFirebase(email: string, motDePasse: string, login: string, seSouvenirDeMoi: boolean): Promise<UtilisateurConnecteDto> {
  try {
    await definirPersistance(seSouvenirDeMoi)
    await createUserWithEmailAndPassword(authentificationFirebase, email, motDePasse)
    const response = await envoyerRequeteApi('/auth/inscription', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login }),
    })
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
    const response = await envoyerRequeteApi('/auth/synchroniser', { method: 'POST' })
    return await lireUtilisateur(response, 'Connexion impossible pour le moment.')
  }
  catch (erreur) {
    if (erreur instanceof ErreurAuthentificationApi) throw erreur
    throw new ErreurAuthentificationApi('Connexion Google impossible pour le moment.')
  }
}

export async function deconnecterUtilisateur(): Promise<void> {
  await signOut(authentificationFirebase)
}

export async function recupererUtilisateurCourant(): Promise<UtilisateurConnecteDto> {
  const response = await envoyerRequeteApi('/auth/moi')
  return lireUtilisateur(response, 'Connexion requise.')
}

export function observerAuthentificationFirebase(callback: () => void) {
  return onAuthStateChanged(authentificationFirebase, callback)
}
