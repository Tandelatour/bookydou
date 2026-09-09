import { initializeApp } from 'firebase/app'
import { getAuth, onAuthStateChanged } from 'firebase/auth'
import { synchroniserCompteCache } from './cacheRequetesApi'

const configurationFirebase = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

if (Object.values(configurationFirebase).some((valeur) => !valeur)) {
  throw new Error('La configuration Firebase est incomplète.')
}

export const authentificationFirebase = getAuth(initializeApp(configurationFirebase))

onAuthStateChanged(authentificationFirebase, synchroniserCompteCache)
