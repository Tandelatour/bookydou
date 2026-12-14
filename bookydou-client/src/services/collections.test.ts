import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CollectionDetailDto } from '../dto/collections/CollectionDto'
import { invaliderCacheCollection, recupererCollection } from './collections'

vi.mock('./firebase', () => ({
  authentificationFirebase: { authStateReady: () => Promise.resolve(), currentUser: null },
}))

function creerCollectionDetail(collectionId: number): CollectionDetailDto {
  return {
    collectionId,
    description: 'Collection de test',
    estProprietaire: true,
    livres: [],
    nom: 'Collection test',
    proprietaireLogin: 'lecteur',
    role: 'Gestion',
  } as CollectionDetailDto
}

describe('cache des collections', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('partage le detail pendant sa duree de cache', async () => {
    const detail = creerCollectionDetail(901)
    const recuperer = vi.fn().mockResolvedValue(new Response(JSON.stringify(detail), { status: 200 }))
    vi.stubGlobal('fetch', recuperer)

    const premierResultat = await recupererCollection(901)
    const secondResultat = await recupererCollection(901)

    expect(secondResultat).toEqual(premierResultat)
    expect(recuperer).toHaveBeenCalledTimes(1)
    invaliderCacheCollection(901)
  })

  it('force une nouvelle requete apres invalidation', async () => {
    const recuperer = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(creerCollectionDetail(902)), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(creerCollectionDetail(902)), { status: 200 }))
    vi.stubGlobal('fetch', recuperer)

    await recupererCollection(902)
    invaliderCacheCollection(902)
    await recupererCollection(902)

    expect(recuperer).toHaveBeenCalledTimes(2)
  })
})
