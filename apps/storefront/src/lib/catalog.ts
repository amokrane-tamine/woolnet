import 'server-only'
import { cache } from 'react'
import demo from '@/data/catalog.json'
import { localizeProduct } from './i18n'
import { getLocale } from './locale'
import type { Catalog, Kind, Product, Variant } from './types'

/**
 * Chargement du catalogue.
 *
 * Si MEDUSA_BACKEND_URL et NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY sont définis et
 * que Medusa répond, le catalogue vient de Medusa (les champs télécom sont lus
 * dans product.metadata.woolnet). Sinon, on utilise src/data/catalog.json :
 * c'est le mode « démo » qui permet de déployer le front seul.
 */
const MEDUSA_URL = process.env.MEDUSA_BACKEND_URL
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY

type MedusaVariant = {
  id: string
  sku: string | null
  title: string
  metadata: Record<string, any> | null
  calculated_price?: { calculated_amount: number } | null
}

type MedusaProduct = {
  handle: string
  title: string
  subtitle: string | null
  description: string | null
  metadata: Record<string, any> | null
  variants: MedusaVariant[]
}

export async function medusaFetch<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  if (!MEDUSA_URL || !PUBLISHABLE_KEY) throw new Error('Medusa non configuré')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), init?.timeoutMs ?? 4000)
  try {
    const response = await fetch(`${MEDUSA_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        'x-publishable-api-key': PUBLISHABLE_KEY,
        ...(init?.headers ?? {}),
      },
    })
    if (!response.ok) {
      throw new Error(`Medusa ${response.status} sur ${path} : ${await response.text()}`)
    }
    return (await response.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

export const isMedusaConfigured = () => Boolean(MEDUSA_URL && PUBLISHABLE_KEY)

export async function getRegionId(): Promise<string> {
  const { regions } = await medusaFetch<{ regions: { id: string; currency_code: string }[] }>('/store/regions')
  const region = regions.find((r) => r.currency_code === 'eur') ?? regions[0]
  if (!region) throw new Error('Aucune région Medusa')
  return region.id
}

function fromMedusa(product: MedusaProduct): Product {
  const telecom = JSON.parse(product.metadata?.woolnet ?? '{}')
  const variants: Variant[] = product.variants.map((variant) => ({
    sku: variant.sku ?? variant.id,
    medusaId: variant.id,
    title: variant.title,
    color: variant.metadata?.color ?? undefined,
    colorHex: variant.metadata?.colorHex ?? undefined,
    storage: variant.metadata?.storage ?? undefined,
    stock: variant.metadata?.stock ?? undefined,
    price: Math.round((variant.calculated_price?.calculated_amount ?? telecom.price / 100) * 100),
  }))
  return {
    ...telecom,
    handle: product.handle,
    title: product.title,
    tagline: product.subtitle ?? '',
    description: product.description ?? '',
    price: variants[0]?.price ?? telecom.price,
    variants,
    specs: telecom.specs ?? [],
  }
}

function demoCatalog(): Catalog {
  const products = (demo.products as unknown as Product[]).map((product) => ({
    ...product,
    variants: product.variants?.length
      ? product.variants
      : [{ sku: product.handle.toUpperCase(), title: 'Standard', price: product.price }],
    specs: product.specs ?? [],
  }))
  return { source: 'demo', products }
}

async function loadCatalog(): Promise<Catalog> {
  if (!isMedusaConfigured()) return demoCatalog()
  try {
    const regionId = await getRegionId()
    const { products } = await medusaFetch<{ products: MedusaProduct[] }>(
      `/store/products?limit=200&region_id=${regionId}&fields=handle,title,subtitle,description,metadata,*variants,*variants.calculated_price`,
      { next: { revalidate: 60 } } as RequestInit,
    )
    if (!products.length) return demoCatalog()
    // On conserve l'ordre éditorial du catalogue de référence
    const order = new Map((demo.products as { handle: string }[]).map((p, index) => [p.handle, index]))
    const mapped = products.map(fromMedusa).sort((a, b) => (order.get(a.handle) ?? 999) - (order.get(b.handle) ?? 999))
    return { source: 'medusa', products: mapped }
  } catch (error) {
    console.warn('[abrodia] Medusa injoignable, bascule sur le catalogue de démo :', (error as Error).message)
    return demoCatalog()
  }
}

/** Catalogue de la requête, dans la langue du visiteur */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const [catalog, locale] = await Promise.all([loadCatalog(), getLocale()])
  return { ...catalog, products: catalog.products.map((product) => localizeProduct(product, locale)) }
})

export async function getProducts(kind?: Kind) {
  const { products } = await getCatalog()
  return kind ? products.filter((product) => product.kind === kind) : products
}

export async function getProduct(handle: string) {
  const { products } = await getCatalog()
  return products.find((product) => product.handle === handle)
}
