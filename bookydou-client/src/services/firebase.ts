import { initializeApp } from 'firebase/app'
import { getAuth, onAuthStateChanged } from 'firebase/auth'
import { synchroniserCompteCache } from './cacheRequetesApi'
import { synchroniserCompteMemoireLocale } from './memoireLocale'

interface ConfigurationFirebaseRuntime {
  apiKey?: string
  authDomain?: string
  projectId?: string
  appId?: string
}

declare global {
  interface Window {
    configurationBookydou?: {
      firebase?: ConfigurationFirebaseRuntime
    }
  }
}

const configurationFirebaseRuntime = window.configurationBookydou?.firebase

const configurationFirebase = {
  apiKey: configurationFirebaseRuntime?.apiKey ?? import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: configurationFirebaseRuntime?.authDomain ?? import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: configurationFirebaseRuntime?.projectId ?? import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: configurationFirebaseRuntime?.appId ?? import.meta.env.VITE_FIREBASE_APP_ID,
}

if (Object.values(configurationFirebase).some((valeur) => !valeur)) {
  throw new Error('La configuration Firebase est incomplète.')
}

export const authentificationFirebase = getAuth(initializeApp(configurationFirebase))

onAuthStateChanged(authentificationFirebase, (compte) => {
  synchroniserCompteCache(compte)
  synchroniserCompteMemoireLocale(compte?.uid ?? null)
})
