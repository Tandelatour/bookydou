const ID_ECRAN_DEMARRAGE = 'ecran-demarrage-initial'
const DUREE_FONDU_MS = 220

export const DELAI_MAXIMUM_ECRAN_DEMARRAGE_MS = 4000

// L'écran de démarrage est posé dans index.html pour couvrir le chargement du
// code : il ne disparaît qu'une fois la première vue réellement prête.
export function retirerEcranDemarrage() {
  const ecran = document.getElementById(ID_ECRAN_DEMARRAGE)

  if (!ecran || ecran.dataset.retrait === 'en-cours') {
    return
  }

  ecran.dataset.retrait = 'en-cours'
  ecran.style.opacity = '0'
  window.setTimeout(() => ecran.remove(), DUREE_FONDU_MS)
}
