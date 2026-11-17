export type Kind = 'plan' | 'phone' | 'iot' | 'accessory' | 'insurance'

export type Spec = { label: string; value: string }

export type Variant = {
  sku: string
  /** Identifiant Medusa de la variante, absent en mode catalogue de secours */
  medusaId?: string
  title: string
  storage?: string
  color?: string
  colorHex?: string
  /** Prix en centimes */
  price: number
  stock?: number
}

export type Product = {
  handle: string
  kind: Kind
  title: string
  brand?: string
  tagline: string
  description: string
  /** Prix de base en centimes (mensuel pour un forfait ou une assurance) */
  price: number
  variants: Variant[]
  specs: Spec[]
  rating?: number
  reviews?: number
  accent?: string
  // Forfaits
  planFor?: 'phone' | 'iot' | 'data'
  data?: string
  network?: string
  /** Remise sur l'appareil, en centimes */
  subsidy?: number
  highlights?: string[]
  popular?: boolean
  // Téléphones et objets
  tags?: string[]
  refurbished?: boolean
  compatiblePlans?: string[]
  // Accessoires
  accessoryType?: string
  compatibleWith?: string[]
  // Assurances
  tiers?: { maxDevicePrice: number; price: number }[]
  recommended?: boolean
}

export type CatalogSource = 'medusa' | 'demo'

export type Catalog = {
  source: CatalogSource
  products: Product[]
}
