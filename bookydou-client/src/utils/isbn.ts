const PREFIXES_ISBN_CODE_BARRES = ['978', '979']

export function normaliserIsbn(valeur: string): string {
  return valeur.toUpperCase().replaceAll(/[^0-9X]/g, '')
}

export function estIsbnValide(valeur: string): boolean {
  const isbn = normaliserIsbn(valeur)

  if (isbn.length === 10) {
    return estIsbn10Valide(isbn)
  }

  if (isbn.length === 13) {
    return estIsbn13Valide(isbn)
  }

  return false
}

export function extraireIsbnDepuisCodeBarres(valeur: string): string | null {
  const isbn = normaliserIsbn(valeur)

  if (!PREFIXES_ISBN_CODE_BARRES.some((prefixe) => isbn.startsWith(prefixe))) {
    return null
  }

  return estIsbn13Valide(isbn) ? isbn : null
}

export function extraireIsbnDepuisTexte(texte: string): string | null {
  const candidats = new Set<string>()
  const texteCorrige = texte
    .toUpperCase()
    .replaceAll(/ISB[N8]/g, ' ')
    .replaceAll(/[OQ]/g, '0')
    .replaceAll(/[IL|]/g, '1')

  for (const ligne of texteCorrige.split(/\r?\n/)) {
    ajouterCandidats(ligne, candidats)
  }

  ajouterCandidats(texteCorrige, candidats)

  const isbn13 = [...candidats].find((candidat) => (
    candidat.length === 13 && (candidat.startsWith('978') || candidat.startsWith('979'))
  ))

  if (isbn13) {
    return isbn13
  }

  return candidats.size === 1 ? [...candidats][0] : null
}

function ajouterCandidats(texte: string, candidats: Set<string>) {
  const texteNumerique = texte.replaceAll(/[^0-9X]/g, '')

  for (const longueur of [13, 10]) {
    for (let index = 0; index <= texteNumerique.length - longueur; index += 1) {
      const candidat = texteNumerique.slice(index, index + longueur)

      if (estIsbnValide(candidat)) {
        candidats.add(candidat)
      }
    }
  }
}

function estIsbn10Valide(isbn: string): boolean {
  if (!/^[0-9]{9}[0-9X]$/.test(isbn)) {
    return false
  }

  const somme = isbn
    .split('')
    .reduce((total, caractere, index) => {
      const valeur = caractere === 'X' ? 10 : Number(caractere)
      return total + valeur * (10 - index)
    }, 0)

  return somme % 11 === 0
}

function estIsbn13Valide(isbn: string): boolean {
  if (!/^\d{13}$/.test(isbn)) {
    return false
  }

  const somme = isbn
    .slice(0, 12)
    .split('')
    .reduce((total, caractere, index) => {
      const multiplicateur = index % 2 === 0 ? 1 : 3
      return total + Number(caractere) * multiplicateur
    }, 0)

  const cleAttendue = (10 - (somme % 10)) % 10
  return cleAttendue === Number(isbn[12])
}
