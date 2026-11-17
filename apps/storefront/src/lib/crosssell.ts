import type { Product } from './types'

/**
 * Règles de cross-sell. Elles sont volontairement simples et lisibles pour la
 * formation : la compatibilité est un graphe de tags.
 *
 * - un téléphone porte des tags (« nova-s5 », « usb-c », « magnetique ») ;
 * - un accessoire déclare les tags qu'il accepte, « * » signifiant universel.
 */

export function isCompatible(accessory: Product, device: Product) {
  const accepted = accessory.compatibleWith ?? []
  if (accepted.includes('*')) return true
  const tags = device.tags ?? []
  return accepted.some((tag) => tags.includes(tag))
}

/** Accessoires compatibles, les protections dédiées d'abord, puis la charge, puis le reste */
export function compatibleAccessories(products: Product[], devices: Product[], exclude: string[] = []) {
  const accessories = products.filter(
    (product) =>
      product.kind === 'accessory' &&
      !exclude.includes(product.handle) &&
      devices.some((device) => isCompatible(product, device)),
  )
  const score = (accessory: Product) => {
    const dedicated = devices.some((device) => accessory.compatibleWith?.includes(device.handle)) ? 0 : 10
    const typeRank = ['Protection', 'Charge', 'Auto', 'Audio', 'Montre'].indexOf(accessory.accessoryType ?? '')
    return dedicated + (typeRank === -1 ? 9 : typeRank)
  }
  return accessories.sort((a, b) => score(a) - score(b))
}

/** Le « pack protection » : coque + verre dédiés au téléphone, s'ils existent */
export function protectionPack(products: Product[], device: Product) {
  const dedicated = products.filter(
    (product) =>
      product.kind === 'accessory' &&
      product.accessoryType === 'Protection' &&
      product.compatibleWith?.includes(device.handle),
  )
  return dedicated.length >= 2 ? dedicated.slice(0, 2) : null
}

/** Forfait immédiatement supérieur, pour la montée en gamme */
export function nextPlan(products: Product[], plan: Product) {
  const sameFamily = products
    .filter((product) => product.kind === 'plan' && product.planFor === plan.planFor)
    .sort((a, b) => a.price - b.price)
  const index = sameFamily.findIndex((product) => product.handle === plan.handle)
  return index >= 0 ? sameFamily[index + 1] : undefined
}
