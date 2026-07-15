import { BookOpen, type LucideIcon, LibraryBig, Search } from 'lucide-react'

export type CleFonctionnaliteAccueil = 'search' | 'reading' | 'collections'

export type DefinitionFonctionnaliteAccueil = {
  cle: CleFonctionnaliteAccueil
  icone: LucideIcon
}

export const definitionsFonctionnalitesAccueil: DefinitionFonctionnaliteAccueil[] = [
  {
    cle: 'search',
    icone: Search,
  },
  {
    cle: 'reading',
    icone: BookOpen,
  },
  {
    cle: 'collections',
    icone: LibraryBig,
  },
]
