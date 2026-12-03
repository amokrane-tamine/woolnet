'use server'

import { getCatalog, getRegionId, isMedusaConfigured, medusaFetch } from './catalog'
import type { CartLine } from './cart'
import type { PaymentPlan, PaymentProvider } from './pricing'

/**
 * Passage de commande.
 *
 * Mode Medusa : crée un panier Medusa, y ajoute les lignes via la route
 * de la boutique (qui recalcule les remises côté serveur), renseigne l'adresse et la
 * livraison, initialise un paiement « système » (paiement fictif de Medusa)
 * puis finalise la commande. Elle apparaît ensuite dans l'admin Medusa.
 *
 * Mode démo (Medusa non configuré) : la commande est simulée.
 */

export type CheckoutInput = {
  lines: CartLine[]
  customer: { email: string; firstName: string; lastName: string; phone: string }
  address: { address1: string; postalCode: string; city: string }
  delivery: 'standard' | 'express'
  sim: 'esim' | 'physique'
  portability: { keepNumber: boolean; number?: string; rio?: string }
  /** Formule de paiement de ce qui se paie aujourd'hui (simulée) */
  payment: PaymentPlan
  paymentProvider: PaymentProvider
  /** Reprise estimée de l'ancien téléphone, versée après contrôle */
  tradeIn?: { model: string; value: number }
}

export type CheckoutResult =
  | { ok: true; mode: 'medusa' | 'demo'; orderNumber: string }
  | { ok: false; error: string }

const demoNumber = () => `OA-${Math.floor(100000 + Math.random() * 900000)}`

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  if (!input.lines.length) return { ok: false, error: 'Votre panier est vide.' }

  if (!isMedusaConfigured()) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    return { ok: true, mode: 'demo', orderNumber: demoNumber() }
  }

  try {
    const { products, source } = await getCatalog()
    if (source !== 'medusa') {
      return { ok: true, mode: 'demo', orderNumber: demoNumber() }
    }

    const variantId = (handle: string, sku?: string) => {
      const product = products.find((p) => p.handle === handle)
      const variant = product?.variants.find((v) => v.sku === sku) ?? product?.variants[0]
      if (!variant?.medusaId) throw new Error(`Produit ${handle} absent de Medusa`)
      return variant.medusaId
    }

    const regionId = await getRegionId()
    const { cart } = await medusaFetch<{ cart: { id: string } }>('/store/carts', {
      method: 'POST',
      body: JSON.stringify({ region_id: regionId, email: input.customer.email }),
    })

    await medusaFetch(`/store/woolnet/carts/${cart.id}/lines`, {
      method: 'POST',
      body: JSON.stringify({
        lines: input.lines.map((line) => {
          const insured = line.insuresLineId ? input.lines.find((l) => l.id === line.insuresLineId) : undefined
          return {
            variant_id: variantId(line.handle, line.sku),
            quantity: line.quantity,
            group_id: line.groupId,
            plan_variant_id: line.planHandle ? variantId(line.planHandle) : undefined,
            device_variant_id: insured ? variantId(insured.handle, insured.sku) : undefined,
          }
        }),
      }),
    })

    const address = {
      first_name: input.customer.firstName,
      last_name: input.customer.lastName,
      phone: input.customer.phone,
      address_1: input.address.address1,
      postal_code: input.address.postalCode,
      city: input.address.city,
      country_code: 'fr',
    }
    await medusaFetch(`/store/carts/${cart.id}`, {
      method: 'POST',
      body: JSON.stringify({
        shipping_address: address,
        billing_address: address,
        metadata: {
          sim: input.sim,
          portability: input.portability.keepNumber ? 'oui' : 'non',
          numero_porte: input.portability.number ?? null,
          rio: input.portability.rio ?? null,
          paiement: input.payment,
          fournisseur_paiement: input.paymentProvider,
          reprise_modele: input.tradeIn?.model ?? null,
          reprise_estimation: input.tradeIn?.value ?? null,
        },
      }),
    })

    const { shipping_options } = await medusaFetch<{ shipping_options: { id: string; name: string }[] }>(
      `/store/shipping-options?cart_id=${cart.id}`,
    )
    const wanted = input.delivery === 'express' ? /express/i : /standard/i
    const option = shipping_options.find((o) => wanted.test(o.name)) ?? shipping_options[0]
    if (option) {
      await medusaFetch(`/store/carts/${cart.id}/shipping-methods`, {
        method: 'POST',
        body: JSON.stringify({ option_id: option.id }),
      })
    }

    const { payment_collection } = await medusaFetch<{ payment_collection: { id: string } }>(
      '/store/payment-collections',
      { method: 'POST', body: JSON.stringify({ cart_id: cart.id }) },
    )
    await medusaFetch(`/store/payment-collections/${payment_collection.id}/payment-sessions`, {
      method: 'POST',
      body: JSON.stringify({ provider_id: 'pp_system_default' }),
    })

    const completed = await medusaFetch<{ type: string; order?: { display_id: number }; error?: { message: string } }>(
      `/store/carts/${cart.id}/complete`,
      { method: 'POST', timeoutMs: 10000 },
    )
    if (completed.type !== 'order' || !completed.order) {
      return { ok: false, error: completed.error?.message ?? 'La commande n’a pas pu être finalisée.' }
    }
    return { ok: true, mode: 'medusa', orderNumber: `OA-${String(completed.order.display_id).padStart(6, '0')}` }
  } catch (error) {
    console.error('[abrodia] Échec de la commande Medusa', error)
    return { ok: false, error: 'Le service de commande ne répond pas. Réessayez dans quelques instants.' }
  }
}
