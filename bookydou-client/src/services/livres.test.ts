import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LivreDto } from '../dto/livres/LivreDto'
import { invaliderCacheLivre, recupererLivre } from './livres'

vi.mock('./firebase', () => ({
  authentificationFirebase: { authStateReady: () => Promise.resolve(), currentUser: null },
}))

function creerLivre(livreId: number): LivreDto {
  return {
    auteurTexte: 'Auteur test',
    dateCreation: '2026-01-01T00:00:00Z',
    datePublication: '2026',
    description: 'Livre de test',
    editeur: 'Éditeur test',
    editionNom: 'Édition test',
    imageUrl: '',
    isbn: '9780000000000',
    livreId,
    note: null,
    tome: null,
    titre: 'Livre test',
  }
}

describe('cache des livres', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('evite une requete lors d une seconde lecture rapide', async () => {
    const recuperer = vi.fn().mockResolvedValue(new Response(JSON.stringify(creerLivre(801)), { status: 200 }))
    vi.stubGlobal('fetch', recuperer)

    await recupererLivre(801)
    await recupererLivre(801)

    expect(recuperer).toHaveBeenCalledTimes(1)
    invaliderCacheLivre(801)
  })

  it('refait une requete apres invalidation', async () => {
    const recuperer = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(creerLivre(802)), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(creerLivre(802)), { status: 200 }))
    vi.stubGlobal('fetch', recuperer)

    await recupererLivre(802)
    invaliderCacheLivre(802)
    await recupererLivre(802)

    expect(recuperer).toHaveBeenCalledTimes(2)
  })
})
