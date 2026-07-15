import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import traductionEn from '../locales/en.json'
import traductionFr from '../locales/fr.json'

export const CLE_STOCKAGE_LANGUE = 'bookydou-lang'

export type Langue = 'fr' | 'en'

const ressources = {
  fr: { translation: traductionFr },
  en: { translation: traductionEn },
} as const

function obtenirLangueInitiale(): Langue {
  const langueStockee = window.localStorage.getItem(CLE_STOCKAGE_LANGUE)

  return langueStockee === 'en' ? 'en' : 'fr'
}

function synchroniserDocument(langue: Langue) {
  document.documentElement.lang = langue
  document.title = i18n.t('meta.title')
}

const promesseInitialisationI18n = i18n.use(initReactI18next).init({
  resources: ressources,
  lng: obtenirLangueInitiale(),
  fallbackLng: 'fr',
  initAsync: false,
  interpolation: {
    escapeValue: false,
  },
})

void promesseInitialisationI18n.then(() => {
  synchroniserDocument(i18n.language === 'en' ? 'en' : 'fr')
})

i18n.on('languageChanged', (langue) => {
  const langueCourante: Langue = langue === 'en' ? 'en' : 'fr'

  window.localStorage.setItem(CLE_STOCKAGE_LANGUE, langueCourante)
  synchroniserDocument(langueCourante)
})

export default i18n
