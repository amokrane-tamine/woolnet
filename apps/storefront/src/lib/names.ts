import type { Product } from './types'

/** Nom court d'un forfait : « Forfait Max » ou « Max Plan » devient « Max » */
export const planName = (plan: Product) => plan.title.replace(/^Forfait\s+/, '').replace(/\s+Plan$/, '')

/** Nom court d'une assurance : « Assurance Mobile Casse + Vol » ou « Mobile Insurance Damage + Theft » */
export const insuranceName = (insurance: Product) => insurance.title.replace(/^Assurance Mobile\s+/, '').replace(/^Mobile Insurance\s+/, '')

/** Libellé d'un type d'accessoire dans la langue de la page */
export const ACCESSORY_TYPE_LABEL: Record<string, { fr: string; en: string }> = {
  Protection: { fr: 'Protection', en: 'Protection' },
  Charge: { fr: 'Charge', en: 'Charging' },
  Auto: { fr: 'Voiture', en: 'In-car' },
  Audio: { fr: 'Audio', en: 'Audio' },
  Pack: { fr: 'Pack essentiel', en: 'Essentials pack' },
}
