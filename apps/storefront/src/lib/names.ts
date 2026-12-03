import type { Product } from './types'

/** Nom court d'un forfait : « Forfait Max » devient « Max » */
export const planName = (plan: Product) => plan.title.replace(/^Forfait\s+/, '')

/** Nom court d'une assurance : « Assurance Mobile Casse + Vol » devient « Casse + Vol » */
export const insuranceName = (insurance: Product) => insurance.title.replace(/^Assurance Mobile\s+/, '')
