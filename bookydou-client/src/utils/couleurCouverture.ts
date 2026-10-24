// Couleurs sourdes assez foncées pour garder un texte blanc lisible.
const couleursCouvertureRemplacement = [
  '#a2564f',
  '#4f6fae',
  '#835a9c',
  '#13806f',
  '#b07a2e',
  '#4f7a3f',
  '#56677a',
  '#9a4f74',
]

// Un même livre garde toujours la même couleur, d'un affichage à l'autre.
export function obtenirCouleurCouvertureRemplacement(livreId: number) {
  return couleursCouvertureRemplacement[Math.abs(livreId) % couleursCouvertureRemplacement.length]
}
