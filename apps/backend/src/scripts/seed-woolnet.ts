/**
 * Seed du catalogue Woolnet.
 *
 *   npm run seed        (depuis apps/backend)
 *
 * Le catalogue source est apps/storefront/src/data/catalog.json : le même
 * fichier sert de catalogue de secours au storefront quand Medusa n'est pas
 * joignable. Les prix y sont en centimes ; Medusa v2 stocke des montants en
 * unités (euros), d'où la division par 100.
 *
 * Les champs propres au télécom (remise téléphone d'un forfait, compatibilités
 * d'un accessoire, paliers d'une assurance...) sont rangés dans
 * product.metadata.woolnet, au format JSON.
 *
 * Le script est rejouable : il supprime les produits existants avant de
 * recréer le catalogue.
 */
import fs from 'fs'
import path from 'path'
import type { ExecArgs } from '@medusajs/framework/types'
import { ContainerRegistrationKeys, Modules, ProductStatus } from '@medusajs/framework/utils'
import {
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  deleteProductCategoriesWorkflow,
  deleteProductsWorkflow,
  updateShippingOptionsWorkflow,
} from '@medusajs/medusa/core-flows'

type CatalogVariant = {
  sku: string
  title: string
  storage?: string
  color?: string
  colorHex?: string
  price: number
  stock?: number
}

type CatalogProduct = {
  handle: string
  kind: 'plan' | 'phone' | 'iot' | 'accessory' | 'insurance'
  title: string
  tagline: string
  description: string
  price: number
  variants?: CatalogVariant[]
  [key: string]: unknown
}

const CATEGORIES: Record<CatalogProduct['kind'], { name: string; handle: string }> = {
  plan: { name: 'Forfaits', handle: 'forfaits' },
  phone: { name: 'Téléphones', handle: 'telephones' },
  iot: { name: 'Objets connectés', handle: 'objets-connectes' },
  accessory: { name: 'Accessoires', handle: 'accessoires' },
  insurance: { name: 'Assurances', handle: 'assurances' },
}

function loadCatalog(): CatalogProduct[] {
  const candidates = [
    path.resolve(process.cwd(), '../storefront/src/data/catalog.json'),
    path.resolve(__dirname, '../../../storefront/src/data/catalog.json'),
  ]
  const file = candidates.find((candidate) => fs.existsSync(candidate))
  if (!file) {
    throw new Error('catalog.json introuvable. Lancez le script depuis apps/backend.')
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')).products
}

function buildOptions(product: CatalogProduct) {
  const variants: CatalogVariant[] = product.variants?.length
    ? product.variants
    : [{ sku: product.handle.toUpperCase(), title: 'Standard', price: product.price }]

  const hasStorage = variants.some((variant) => variant.storage)
  const hasColor = variants.some((variant) => variant.color)

  const optionValues = (variant: CatalogVariant): Record<string, string> => {
    if (hasStorage && hasColor) return { Stockage: variant.storage!, Couleur: variant.color! }
    if (hasColor) return { Couleur: variant.color! }
    return { Version: variant.title }
  }

  const optionTitles = hasStorage && hasColor ? ['Stockage', 'Couleur'] : hasColor ? ['Couleur'] : ['Version']
  const options = optionTitles.map((title) => ({
    title,
    values: Array.from(new Set(variants.map((variant) => optionValues(variant)[title]))),
  }))

  return { variants, options, optionValues }
}

export default async function seedWoolnet({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const salesChannelService = container.resolve(Modules.SALES_CHANNEL)

  const catalog = loadCatalog()

  // 1. Nettoyage : produits et catégories existants
  const { data: existingProducts } = await query.graph({ entity: 'product', fields: ['id'] })
  if (existingProducts.length) {
    await deleteProductsWorkflow(container).run({ input: { ids: existingProducts.map((p) => p.id) } })
    logger.info(`${existingProducts.length} produits supprimés`)
  }
  const { data: existingCategories } = await query.graph({ entity: 'product_category', fields: ['id'] })
  if (existingCategories.length) {
    await deleteProductCategoriesWorkflow(container).run({ input: existingCategories.map((c) => c.id) })
  }

  // 2. Catégories
  const { result: categories } = await createProductCategoriesWorkflow(container).run({
    input: {
      product_categories: Object.values(CATEGORIES).map((category) => ({
        ...category,
        is_active: true,
      })),
    },
  })
  const categoryId = (kind: CatalogProduct['kind']) =>
    categories.find((category) => category.handle === CATEGORIES[kind].handle)!.id

  // 3. Canal de vente et profil d'expédition créés par le seed initial
  const [salesChannel] = await salesChannelService.listSalesChannels({ name: 'Default Sales Channel' })
  const [shippingProfile] = await fulfillment.listShippingProfiles({ type: 'default' })

  // 4. Produits
  const products = catalog.map((product) => {
    const { variants, options, optionValues } = buildOptions(product)
    const { variants: _variants, title, handle, description, tagline, ...telecom } = product

    return {
      title,
      handle,
      subtitle: tagline,
      description,
      status: ProductStatus.PUBLISHED,
      category_ids: [categoryId(product.kind)],
      shipping_profile_id: shippingProfile?.id,
      sales_channels: salesChannel ? [{ id: salesChannel.id }] : [],
      metadata: { woolnet: JSON.stringify(telecom) },
      options,
      variants: variants.map((variant) => ({
        title: variant.title,
        sku: variant.sku,
        manage_inventory: false,
        options: optionValues(variant),
        metadata: {
          color: variant.color ?? null,
          colorHex: variant.colorHex ?? null,
          storage: variant.storage ?? null,
          stock: variant.stock ?? null,
        },
        prices: [{ amount: variant.price / 100, currency_code: 'eur' }],
      })),
    }
  })

  await createProductsWorkflow(container).run({ input: { products } })
  logger.info(`Catalogue Woolnet créé : ${products.length} produits`)

  // 5. Modes de livraison : standard offerte, express à 4,90 €
  const { data: regions } = await query.graph({ entity: 'region', fields: ['id', 'currency_code'] })
  const region = regions.find((r) => r.currency_code === 'eur')
  const shippingOptions = await fulfillment.listShippingOptions({})
  const delivery: Record<string, { name: string; amount: number }> = {
    'Standard Shipping': { name: 'Livraison standard', amount: 0 },
    'Express Shipping': { name: 'Livraison express 24 h', amount: 4.9 },
    'Livraison standard': { name: 'Livraison standard', amount: 0 },
    'Livraison express 24 h': { name: 'Livraison express 24 h', amount: 4.9 },
  }
  const updates = shippingOptions
    .filter((option) => delivery[option.name])
    .map((option) => ({
      id: option.id,
      name: delivery[option.name].name,
      prices: [
        { currency_code: 'eur', amount: delivery[option.name].amount },
        ...(region ? [{ region_id: region.id, amount: delivery[option.name].amount }] : []),
      ],
    }))
  if (updates.length) {
    await updateShippingOptionsWorkflow(container).run({ input: updates })
    logger.info('Modes de livraison mis à jour')
  }
}
