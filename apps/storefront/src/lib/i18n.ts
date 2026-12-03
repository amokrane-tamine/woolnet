import enCatalog from '@/data/catalog.en.json'
import type { Product } from './types'

/**
 * Deux langues : anglais (par défaut) et français. La langue est gardée dans
 * le cookie `lang`. Les textes d'interface s'écrivent dans les deux langues à
 * l'endroit où ils servent : t('Ajouter au panier', 'Add to cart').
 */

export type Locale = 'en' | 'fr'
export const LOCALES: Locale[] = ['en', 'fr']
export const DEFAULT_LOCALE: Locale = 'en'
export const LOCALE_COOKIE = 'lang'

export const isLocale = (value?: string | null): value is Locale => value === 'en' || value === 'fr'

const NUMBER_LOCALE: Record<Locale, string> = { en: 'en-IE', fr: 'fr-FR' }

export function makeT(locale: Locale) {
  const tag = NUMBER_LOCALE[locale]
  const euro = new Intl.NumberFormat(tag, { style: 'currency', currency: 'EUR' })
  const euroRound = new Intl.NumberFormat(tag, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
  return {
    locale,
    /** Texte dans la langue courante : français puis anglais */
    t: (fr: string, en: string) => (locale === 'fr' ? fr : en),
    /** Montant en centimes : 109900 → « 1 099 € » ou « €1,099 » */
    fp: (cents: number) => (cents % 100 === 0 ? euroRound.format(cents / 100) : euro.format(cents / 100)),
    /** Nombre (notes, avis) */
    num: (value: number) => value.toLocaleString(tag),
    /** « /mois » ou « /month » */
    perMonth: locale === 'fr' ? '/mois' : '/month',
  }
}

export type T = ReturnType<typeof makeT>

type Override = Partial<Pick<Product, 'title' | 'tagline' | 'description' | 'highlights' | 'specs' | 'data' | 'network' | 'webExclusive'>> & {
  variants?: { color?: string; storage?: string; title?: string }[]
}

/** Textes du catalogue dans la langue demandée (le catalogue source est en français) */
export function localizeProduct(product: Product, locale: Locale): Product {
  if (locale === 'fr') return product
  const override = (enCatalog as Record<string, Override>)[product.handle]
  if (!override) return product
  const { variants, ...fields } = override
  return {
    ...product,
    ...fields,
    variants: product.variants.map((variant, index) => ({ ...variant, ...(variants?.[index] ?? {}) })),
  }
}
