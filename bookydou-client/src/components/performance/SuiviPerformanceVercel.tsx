import { track } from '@vercel/analytics'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { useEffect } from 'react'

function estEchecChargementRessource(erreur: unknown): boolean {
  const message = erreur instanceof Error ? erreur.message : String(erreur ?? '')
  return /dynamically imported module|importing a module script failed|failed to fetch/i.test(message)
}

function SuiviPerformanceVercel() {
  useEffect(() => {
    if (!import.meta.env.PROD) {
      return
    }

    const signalerErreur = (erreur: unknown) => {
      if (estEchecChargementRessource(erreur)) {
        track('echec_chargement_ressource', { type: 'chunk' })
      }
    }

    const gererErreur = (event: ErrorEvent) => signalerErreur(event.error ?? event.message)
    const gererRejet = (event: PromiseRejectionEvent) => signalerErreur(event.reason)
    window.addEventListener('error', gererErreur)
    window.addEventListener('unhandledrejection', gererRejet)

    return () => {
      window.removeEventListener('error', gererErreur)
      window.removeEventListener('unhandledrejection', gererRejet)
    }
  }, [])

  return import.meta.env.PROD ? (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  ) : null
}

export default SuiviPerformanceVercel
