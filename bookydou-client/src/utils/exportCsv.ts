type LigneCsv = Record<string, string | number | null>

export function convertirEnCsv(lignes: LigneCsv[]) {
  if (lignes.length === 0) {
    return ''
  }

  const entetes = Object.keys(lignes[0])
  const contenu = lignes.map((ligne) => entetes.map((entete) => echapperCsv(ligne[entete])).join(';'))
  return [entetes.join(';'), ...contenu].join('\n')
}

export function telechargerCsv(nomFichier: string, lignes: LigneCsv[]) {
  const lien = document.createElement('a')
  // Sans cette marque d'encodage, Excel affiche mal les accents.
  lien.href = URL.createObjectURL(new Blob(['\uFEFF', convertirEnCsv(lignes)], { type: 'text/csv;charset=utf-8' }))
  lien.download = nomFichier
  lien.click()
  URL.revokeObjectURL(lien.href)
}

function echapperCsv(valeur: string | number | null) {
  // Un texte commençant par un de ces signes serait exécuté comme une formule par Excel :
  // l'apostrophe le fait lire comme du texte.
  const texte = typeof valeur === 'string' ? valeur.replace(/^[=+\-@\t\r]/, "'$&") : String(valeur ?? '')
  return `"${texte.replaceAll('"', '""')}"`
}
