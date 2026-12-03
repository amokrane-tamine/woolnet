import type { Product } from './types'

/**
 * Règles de cross-sell, écrites une seule fois et utilisées partout
 * (fiche produit, tiroir d'ajout, panier, liste des accessoires).
 * Elles suivent les bonnes pratiques du diagnostic « Digital additional sales »
 * (Sofrecom, novembre 2026) :
 *
 * - n'afficher que les accessoires qui vont avec l'appareil, en trois groupes
 *   courts (protéger, charger, écouter) et un pack à prix de pack ;
 * - proposer un téléphone juste après le forfait, avec sa remise ;
 * - proposer un objet connecté assorti au téléphone, ou à qui garde le sien.
 *
 * La compatibilité est un graphe de tags :
 * - un téléphone porte des tags (« nova-s5 », « usb-c », « magnetique ») ;
 * - un accessoire déclare les tags qu'il accepte, « * » signifiant universel.
 */

export function isCompatible(accessory: Product, device: Product) {
  const accepted = accessory.compatibleWith ?? []
  if (accepted.includes('*')) return true
  const tags = device.tags ?? []
  return accepted.includes(device.handle) || accepted.some((tag) => tags.includes(tag))
}

/** Les trois usages montrés au client, dans cet ordre */
export const ACCESSORY_GROUPS = [
  { id: 'proteger', label: 'Protéger', labelEn: 'Protect', types: ['Protection'] },
  { id: 'charger', label: 'Charger', labelEn: 'Charge', types: ['Charge', 'Auto'] },
  { id: 'ecouter', label: 'Écouter', labelEn: 'Listen', types: ['Audio'] },
] as const

export type AccessoryGroupId = (typeof ACCESSORY_GROUPS)[number]['id']

export function accessoryGroup(accessory: Product): AccessoryGroupId | undefined {
  return ACCESSORY_GROUPS.find((group) => (group.types as readonly string[]).includes(accessory.accessoryType ?? ''))?.id
}

const isPack = (product: Product) => Boolean(product.bundle?.length)

/** Accessoires compatibles, hors packs : les protections dédiées d'abord, puis la charge, puis le reste */
export function compatibleAccessories(products: Product[], devices: Product[], exclude: string[] = []) {
  const accessories = products.filter(
    (product) =>
      product.kind === 'accessory' &&
      !isPack(product) &&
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

/** Sélection courte par usage : au plus `perGroup` articles par groupe */
export function groupedAccessories(products: Product[], devices: Product[], exclude: string[] = [], perGroup = 2) {
  const list = compatibleAccessories(products, devices, exclude)
  return ACCESSORY_GROUPS.map((group) => ({
    ...group,
    items: list.filter((accessory) => accessoryGroup(accessory) === group.id).slice(0, perGroup),
  })).filter((group) => group.items.length > 0)
}

/** Le pack essentiel d'un appareil (vendu comme un seul article, à prix de pack) */
export function packFor(products: Product[], device: Product) {
  return products.find((product) => product.kind === 'accessory' && isPack(product) && product.compatibleWith?.includes(device.handle))
}

/** Prix des articles du pack achetés un par un */
export function packListPrice(products: Product[], pack: Product) {
  return (pack.bundle ?? []).reduce((sum, handle) => sum + (products.find((p) => p.handle === handle)?.price ?? 0), 0)
}

/** Articles du pack, pour éviter de les proposer en double */
export function packContents(pack?: Product) {
  return pack?.bundle ?? []
}

/** Objets connectés assortis à un téléphone (même marque d'abord) */
export function pairedConnectedObjects(products: Product[], device: Product) {
  return products.filter((product) => product.kind === 'iot' && product.pairsWith?.includes(device.handle))
}

/** Objets à proposer à un client qui prend un forfait sans téléphone */
export function connectedObjectsForPlanOnly(products: Product[]) {
  return products.filter((product) => product.kind === 'iot' && (product.pairsWith?.length ?? 0) > 0).slice(0, 2)
}

/** Téléphones à proposer juste après un forfait : la règle éditoriale du forfait, sinon les moins chers après remise */
export function recommendedPhones(products: Product[], plan: Product, limit = 3) {
  const phones = products.filter((product) => product.kind === 'phone')
  const chosen = (plan.recommendedPhones ?? [])
    .map((handle) => phones.find((phone) => phone.handle === handle))
    .filter(Boolean) as Product[]
  return (chosen.length ? chosen : phones).slice(0, limit)
}

/** Forfait immédiatement supérieur, pour la montée en gamme */
export function nextPlan(products: Product[], plan: Product) {
  const sameFamily = products
    .filter((product) => product.kind === 'plan' && product.planFor === plan.planFor)
    .sort((a, b) => a.price - b.price)
  const index = sameFamily.findIndex((product) => product.handle === plan.handle)
  return index >= 0 ? sameFamily[index + 1] : undefined
}
