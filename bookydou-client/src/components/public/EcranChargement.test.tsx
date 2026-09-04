import { act, cleanup, render, screen } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EcranChargement from './EcranChargement'

function afficherEcranChargement(delaiMs?: number) {
  return render(
    <MantineProvider>
      <EcranChargement delaiMs={delaiMs} />
    </MantineProvider>,
  )
}

describe('EcranChargement', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.matchMedia = vi.fn().mockImplementation((requete: string) => ({
      matches: false,
      media: requete,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('ignore les chargements termines avant le delai d affichage', () => {
    afficherEcranChargement()

    expect(screen.queryByRole('status')).toBeNull()

    act(() => {
      vi.advanceTimersByTime(199)
    })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('affiche le chargement apres le delai prevu', () => {
    afficherEcranChargement()

    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(screen.getByRole('status')).toBeTruthy()
  })

  it('affiche immediatement un chargement bloquant', () => {
    afficherEcranChargement(0)

    expect(screen.getByRole('status')).toBeTruthy()
  })
})
