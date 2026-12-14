import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ErreurAuthentificationApi, recupererUtilisateurCourant } from '../services/authentification'
import { SessionUtilisateurProvider, useSessionUtilisateur } from './useSessionUtilisateur'

vi.mock('../services/authentification', () => ({
  ErreurAuthentificationApi: class ErreurAuthentificationApi extends Error {
    readonly codeStatut: number | null

    constructor(message: string, codeStatut: number | null = null) {
      super(message)
      this.codeStatut = codeStatut
    }
  },
  // Comme onAuthStateChanged de Firebase, l'observateur est appelé dès son abonnement.
  observerAuthentificationFirebase: vi.fn((rappel: () => void) => {
    rappel()
    return () => {}
  }),
  recupererUtilisateurCourant: vi.fn(),
}))

function ConsommateurSession() {
  const { sessionChargee, utilisateurConnecte } = useSessionUtilisateur()

  return (
    <div>
      {sessionChargee ? utilisateurConnecte?.login ?? 'aucun' : 'chargement'}
    </div>
  )
}

describe('SessionUtilisateurProvider', () => {
  it('charge l utilisateur connecte au demarrage', async () => {
    vi.mocked(recupererUtilisateurCourant).mockResolvedValue({
      utilisateurId: 1,
      email: 'lecteur@bookydou.fr',
      login: 'lecteur',
    })

    render(
      <SessionUtilisateurProvider>
        <ConsommateurSession />
      </SessionUtilisateurProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('lecteur')).toBeTruthy()
    })
  })

  it('retombe sur une session vide en cas de 401', async () => {
    vi.mocked(recupererUtilisateurCourant).mockRejectedValue(
      new ErreurAuthentificationApi('Connexion requise.', 401),
    )

    render(
      <SessionUtilisateurProvider>
        <ConsommateurSession />
      </SessionUtilisateurProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('aucun')).toBeTruthy()
    })
  })
})
