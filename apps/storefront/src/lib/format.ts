const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const euroRound = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

/** Formate un montant en centimes : 109900 → « 1 099 € », 1499 → « 14,99 € » */
export function formatPrice(cents: number) {
  return cents % 100 === 0 ? euroRound.format(cents / 100) : euro.format(cents / 100)
}

/** Sépare euros et centimes pour l'affichage typographique des prix */
export function splitPrice(cents: number) {
  const euros = Math.floor(cents / 100)
  const rest = cents % 100
  return {
    euros: new Intl.NumberFormat('fr-FR').format(euros),
    cents: rest ? `,${String(rest).padStart(2, '0')}` : '',
  }
}

export const KIND_PATH: Record<string, string> = {
  plan: '/forfaits',
  phone: '/telephones',
  iot: '/objets-connectes',
  accessory: '/accessoires',
  insurance: '/assurances',
}

export function productUrl(product: { kind: string; handle: string }) {
  return `${KIND_PATH[product.kind]}/${product.handle}`
}
