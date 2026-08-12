import { render, screen } from '@testing-library/react'
import type { Mock } from 'vitest'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import RouteProtegee from './RouteProtegee'
import { useSessionUtilisateur } from '../../hooks/useSessionUtilisateur'

vi.mock('../../hooks/useSessionUtilisateur', () => ({
  useSessionUtilisateur: vi.fn(),
}))

function configurerSession(retour: {
  sessionChargee: boolean
  utilisateurConnecte: { utilisateurId: number; email: string; login: string } | null
}) {
  (useSessionUtilisateur as Mock).mockReturnValue({
    ...retour,
    actualiserUtilisateurConnecte: vi.fn(),
    definirUtilisateurConnecte: vi.fn(),
  })
}

describe('RouteProtegee', () => {
  it('redirige vers la connexion quand la session est absente', () => {
    configurerSession({ sessionChargee: true, utilisateurConnecte: null })

    render(
      <MemoryRouter initialEntries={['/prive']}>
        <Routes>
          <Route
            path="/prive"
            element={(
              <RouteProtegee>
                <div>Zone privee</div>
              </RouteProtegee>
            )}
          />
          <Route path="/connexion" element={<div>Connexion</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Connexion')).toBeTruthy()
  })

  it('affiche le contenu protege quand la session est chargee', () => {
    configurerSession({
      sessionChargee: true,
      utilisateurConnecte: {
        utilisateurId: 1,
        email: 'lecteur@bookydou.fr',
        login: 'lecteur',
      },
    })

    render(
      <MemoryRouter initialEntries={['/prive']}>
        <Routes>
          <Route
            path="/prive"
            element={(
              <RouteProtegee>
                <div>Zone privee</div>
              </RouteProtegee>
            )}
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Zone privee')).toBeTruthy()
  })
})
