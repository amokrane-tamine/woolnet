import type { Product, Variant } from './types'

/**
 * Règles de prix Orange Abrodia, partagées entre l'affichage et le panier.
 * Le backend Medusa applique les mêmes règles côté serveur
 * (apps/backend/src/api/store/woolnet/carts/[id]/lines/route.ts).
 */

export const PHONE_COMMITMENT_MONTHS = 24
export const IOT_COMMITMENT_MONTHS = 12
export const MIN_DEVICE_PRICE = 100 // 1 € : prix plancher d'un téléphone subventionné

/** Paiement en plusieurs fois sans frais, sur tout le panier (téléphone, accessoires, objets) */
export const INSTALLMENT_MONTHS = 24
export const INSTALLMENT_MIN_TOTAL = 10000 // 100 €

/** Coût moyen d'une réparation d'écran, montré quand le client refuse l'assurance */
export const SCREEN_REPAIR_COST = 40000

/** Le forfait donne-t-il droit à une remise sur cet appareil ? */
export function isEligiblePlan(device: Product, plan: Product) {
  if (device.kind === 'phone') return plan.planFor === 'phone' && (plan.subsidy ?? 0) > 0
  if (device.kind === 'iot') return (device.compatiblePlans ?? []).includes(plan.handle)
  return false
}

/** Prix de l'appareil, remisé si un forfait éligible est choisi */
export function devicePrice(device: Product, variant: Variant, plan?: Product | null) {
  if (!plan || !isEligiblePlan(device, plan)) return variant.price
  return Math.max(variant.price - (plan.subsidy ?? 0), MIN_DEVICE_PRICE)
}

export function commitmentMonths(device: Product) {
  return device.kind === 'phone' ? PHONE_COMMITMENT_MONTHS : IOT_COMMITMENT_MONTHS
}

/** Prix mensuel d'une assurance selon le palier du téléphone assuré */
export function insurancePrice(insurance: Product, deviceVariant: Variant) {
  const tier = insurance.tiers?.find((t) => deviceVariant.price <= t.maxDevicePrice)
  return tier?.price ?? insurance.price
}

export const isMonthly = (product: Product) => product.kind === 'plan' || product.kind === 'insurance'

/** Un montant payable aujourd'hui peut-il être étalé ? */
export const canPayInInstallments = (cents: number) => cents >= INSTALLMENT_MIN_TOTAL

/** Mensualité sans frais, arrondie au centime supérieur */
export function installment(cents: number, months = INSTALLMENT_MONTHS) {
  return Math.ceil(cents / months)
}
