/**
 * Suivi de l'entonnoir des ventes additionnelles (recommandation 1 du
 * diagnostic) : chaque suggestion affichée, ajoutée ou refusée produit un
 * événement, à côté de la conversion principale.
 *
 * Les événements sont poussés dans window.dataLayer, que lit un outil
 * d'analytics (Amplitude, PostHog, GTM…). Sans outil branché, ils restent
 * visibles dans la console du navigateur en développement.
 */

export type CrossSellPlacement = 'fiche' | 'tiroir' | 'panier' | 'liste' | 'confirmation'

export type TrackEvent =
  | { event: 'cross_sell_view'; placement: CrossSellPlacement; offer: string; product?: string }
  | { event: 'cross_sell_add'; placement: CrossSellPlacement; offer: string; product?: string; value?: number }
  | { event: 'insurance_choice'; placement: CrossSellPlacement; choice: string; product?: string }
  | { event: 'payment_choice'; placement: CrossSellPlacement; choice: string; product?: string }
  | { event: 'trade_in_estimate'; model: string; value: number }
  | { event: 'add_to_cart'; product: string; value: number }
  | { event: 'purchase'; order: string; value: number; installments: boolean }

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
  }
}

export function track(payload: TrackEvent) {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer ?? []
  window.dataLayer.push({ ...payload, at: Date.now() })
  if (process.env.NODE_ENV !== 'production') console.debug('[suivi]', payload)
}
