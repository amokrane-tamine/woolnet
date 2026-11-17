import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { ContainerRegistrationKeys, MedusaError } from '@medusajs/framework/utils'
import { addToCartWorkflow } from '@medusajs/medusa/core-flows'

/**
 * POST /store/woolnet/carts/:id/lines
 *
 * Ajoute des lignes au panier en appliquant les règles de prix Woolnet côté
 * serveur (le storefront ne fait qu'afficher ces prix, il ne les impose pas) :
 *
 * - téléphone ou objet connecté pris avec un forfait compatible : prix remisé
 *   du montant `subsidy` du forfait, avec engagement ;
 * - forfait et assurance : facturés au mois. La ligne vaut 0 € dans la commande
 *   (rien à payer aujourd'hui) et le prix mensuel est conservé en métadonnée ;
 * - assurance : prix mensuel selon le palier du téléphone assuré.
 */
type LineInput = {
  variant_id: string
  quantity?: number
  /** Variante du forfait associé à un téléphone ou un objet connecté */
  plan_variant_id?: string
  /** Variante du téléphone couvert par une assurance */
  device_variant_id?: string
  /** Identifiant commun aux lignes d'un même pack (forfait + téléphone + assurance) */
  group_id?: string
}

type VariantRow = {
  id: string
  title: string
  prices: { amount: number; currency_code: string }[]
  product: { handle: string; title: string; metadata: Record<string, unknown> | null }
}

const telecom = (variant: VariantRow): Record<string, any> => {
  const raw = variant.product.metadata?.woolnet
  return typeof raw === 'string' ? JSON.parse(raw) : {}
}

const eurPrice = (variant: VariantRow) =>
  Number(variant.prices.find((price) => price.currency_code === 'eur')?.amount ?? 0)

export async function POST(req: MedusaRequest<{ lines: LineInput[] }>, res: MedusaResponse) {
  const cartId = req.params.id
  const lines = req.body?.lines ?? []
  if (!lines.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, 'Aucune ligne à ajouter')
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const ids = Array.from(
    new Set(lines.flatMap((line) => [line.variant_id, line.plan_variant_id, line.device_variant_id]).filter(Boolean)),
  ) as string[]

  const { data } = await query.graph({
    entity: 'product_variant',
    fields: ['id', 'title', 'prices.amount', 'prices.currency_code', 'product.handle', 'product.title', 'product.metadata'],
    filters: { id: ids },
  })
  const variants = new Map((data as unknown as VariantRow[]).map((variant) => [variant.id, variant]))
  const get = (id: string) => {
    const variant = variants.get(id)
    if (!variant) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Variante ${id} introuvable`)
    return variant
  }

  const items = lines.map((line) => {
    const variant = get(line.variant_id)
    const info = telecom(variant)
    const listPrice = eurPrice(variant)
    const metadata: Record<string, unknown> = { kind: info.kind, group_id: line.group_id ?? null }

    if (info.kind === 'plan') {
      metadata.monthly_price = listPrice
      return { variant_id: variant.id, quantity: 1, unit_price: 0, metadata }
    }

    if (info.kind === 'insurance') {
      if (!line.device_variant_id) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "Une assurance doit être rattachée à un téléphone")
      }
      const device = get(line.device_variant_id)
      if (telecom(device).kind !== 'phone') {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "L'assurance ne couvre que les téléphones")
      }
      const devicePrice = eurPrice(device) * 100
      const tier = (info.tiers ?? []).find((t: any) => devicePrice <= t.maxDevicePrice)
      metadata.monthly_price = (tier?.price ?? info.price) / 100
      metadata.insured_variant_id = device.id
      metadata.insured_title = `${device.product.title} ${device.title}`
      return { variant_id: variant.id, quantity: 1, unit_price: 0, metadata }
    }

    if ((info.kind === 'phone' || info.kind === 'iot') && line.plan_variant_id) {
      const plan = get(line.plan_variant_id)
      const planInfo = telecom(plan)
      const eligible =
        info.kind === 'phone'
          ? planInfo.planFor === 'phone' && planInfo.subsidy > 0
          : (info.compatiblePlans ?? []).includes(plan.product.handle)
      if (eligible) {
        const subsidy = planInfo.subsidy / 100
        metadata.plan_handle = plan.product.handle
        metadata.list_price = listPrice
        metadata.subsidy = subsidy
        metadata.commitment_months = info.kind === 'phone' ? 24 : 12
        return {
          variant_id: variant.id,
          quantity: 1,
          unit_price: Math.max(listPrice - subsidy, 1),
          metadata,
        }
      }
    }

    return { variant_id: variant.id, quantity: line.quantity ?? 1, metadata }
  })

  await addToCartWorkflow(req.scope).run({ input: { cart_id: cartId, items } })

  const {
    data: [cart],
  } = await query.graph({
    entity: 'cart',
    fields: ['id', 'total', 'subtotal', 'currency_code', 'items.*'],
    filters: { id: cartId },
  })

  res.json({ cart })
}
