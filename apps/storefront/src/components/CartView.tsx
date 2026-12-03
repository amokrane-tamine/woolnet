'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { type PricedLine, useCart } from '@/lib/cart'
import { groupedAccessories, nextPlan, packContents, packFor, packListPrice } from '@/lib/crosssell'
import { formatPrice, productUrl } from '@/lib/format'
import { insuranceName, planName } from '@/lib/names'
import { devicePrice, insurancePrice, isEligiblePlan, SCREEN_REPAIR_COST } from '@/lib/pricing'
import { track } from '@/lib/track'
import type { Product } from '@/lib/types'
import { CartSummary } from './CartSummary'
import { ProductVisual } from './ProductVisual'

function LinePrice({ line }: { line: PricedLine }) {
  return (
    <div className="text-right">
      <p className="mb-0 text-[1.25rem] font-bold">
        {formatPrice(line.unitPrice * line.quantity)}
        {line.monthly && <span className="text-[0.875rem]">/mois</span>}
      </p>
      {line.unitPrice < line.listPrice && !line.monthly && (
        <p className="mb-0 text-[0.875rem] text-muted line-through">{formatPrice(line.listPrice * line.quantity)}</p>
      )}
    </div>
  )
}

function LineRow({ line }: { line: PricedLine }) {
  const { removeLine, setQuantity } = useCart()
  return (
    <li className="flex items-center gap-4 py-4">
      <div className="grid h-16 w-16 flex-none place-items-center bg-page-2">
        <ProductVisual product={line.product} color={line.variant.colorHex} className="h-14 w-14" />
      </div>
      <div className="min-w-0 flex-1">
        <Link href={productUrl(line.product)} className="font-bold text-ink">{line.product.title}</Link>
        <p className="mb-0 text-[0.875rem] text-muted">
          {line.variant.title !== 'Standard' && line.variant.title}
          {line.product.kind === 'plan' && `${line.product.data} en ${line.product.network}`}
          {line.planHandle && line.unitPrice < line.listPrice && `, remise forfait de ${formatPrice(line.listPrice - line.unitPrice)}`}
        </p>
        <div className="mt-1 flex items-center gap-3 text-[0.875rem]">
          {line.product.kind === 'accessory' && (
            <span className="inline-flex items-center border-1 border-line">
              <button type="button" className="h-10 w-10 border-0 bg-transparent font-bold text-ink hover:bg-surface-2" onClick={() => setQuantity(line.id, line.quantity - 1)} aria-label={`Retirer un ${line.product.title}`}>−</button>
              <span className="w-8 text-center font-bold" aria-live="polite">{line.quantity}</span>
              <button type="button" className="h-10 w-10 border-0 bg-transparent font-bold text-ink hover:bg-surface-2" onClick={() => setQuantity(line.id, line.quantity + 1)} aria-label={`Ajouter un ${line.product.title}`}>+</button>
            </span>
          )}
          <button type="button" className="link link-small" onClick={() => removeLine(line.id)}>
            Retirer
          </button>
        </div>
      </div>
      <LinePrice line={line} />
    </li>
  )
}

/** Offres contextuelles affichées sous un appareil du panier : assurance argumentée, forfait, montée en gamme */
function DeviceUpsells({ device, group }: { device: PricedLine; group: PricedLine[] }) {
  const { products, addInsurance, attachPlan, changePlan } = useCart()
  const planLine = group.find((l) => l.product.kind === 'plan')
  const insured = group.some((l) => l.insuresLineId === device.id)
  const offers: React.ReactNode[] = []

  if (device.product.kind === 'phone' && !insured) {
    const insurances = products.filter((p) => p.kind === 'insurance')
    offers.push(
      <div key="insurance" className="bg-warm p-4">
        <p className="mb-1 font-bold">Ce téléphone n’est pas assuré</p>
        <p className="mb-3 text-[0.875rem]">Un écran cassé coûte {formatPrice(SCREEN_REPAIR_COST)} à réparer en moyenne.</p>
        <div className="flex flex-wrap gap-2">
          {insurances.map((insurance) => (
            <button
              key={insurance.handle}
              type="button"
              className="btn btn-default btn-small"
              onClick={() => {
                track({ event: 'cross_sell_add', placement: 'panier', offer: 'assurance', product: insurance.handle })
                addInsurance(device.id, insurance.handle)
              }}
            >
              {insuranceName(insurance)}, {formatPrice(insurancePrice(insurance, device.variant))}/mois
            </button>
          ))}
        </div>
      </div>,
    )
  }

  if (!planLine) {
    const plans = products.filter((p) => p.kind === 'plan' && isEligiblePlan(device.product, p))
    const best = plans.find((p) => p.popular) ?? plans[plans.length - 1]
    if (best) {
      const price = devicePrice(device.product, device.variant, best)
      offers.push(
        <div key="plan" className="bg-page-2 p-4">
          <p className="mb-1 font-bold">
            Avec le {best.title}, ce {device.product.kind === 'phone' ? 'téléphone' : 'produit'} passe à {formatPrice(price)}
          </p>
          <p className="mb-3 text-[0.875rem] text-muted">
            Soit {formatPrice(device.listPrice - price)} d’économie, pour {formatPrice(best.price)}/mois.
          </p>
          <button type="button" className="btn btn-strong btn-small" onClick={() => attachPlan(device.id, best.handle)}>
            Ajouter le {best.title}
          </button>
        </div>,
      )
    }
  } else {
    const upgrade = nextPlan(products, planLine.product)
    if (upgrade && isEligiblePlan(device.product, upgrade)) {
      const extraMonthly = upgrade.price - planLine.product.price
      const extraSubsidy = (upgrade.subsidy ?? 0) - (planLine.product.subsidy ?? 0)
      if (extraSubsidy > 0) {
        offers.push(
          <div key="upgrade" className="bg-page-2 p-4">
            <p className="mb-1 font-bold">Passez au {upgrade.title} : {formatPrice(extraSubsidy)} de moins sur le téléphone</p>
            <p className="mb-3 text-[0.875rem] text-muted">
              {upgrade.data} au lieu de {planLine.product.data}, pour {formatPrice(extraMonthly)} de plus par mois.
            </p>
            <button type="button" className="btn btn-default btn-small" onClick={() => changePlan(planLine.id, upgrade.handle)}>
              Passer à {planName(upgrade)}
            </button>
          </div>,
        )
      }
    }
  }

  if (!offers.length) return null
  return <div className="grid gap-3 pb-5">{offers}</div>
}

/** Accessoires qui vont avec un téléphone du panier, par usage, avec son pack */
function CompatibleForDevice({ device, inCart }: { device: Product; inCart: string[] }) {
  const { products, addItem } = useCart()
  const pack = packFor(products, device)
  const packInCart = pack && inCart.includes(pack.handle)
  const groups = groupedAccessories(products, [device], [...inCart, ...packContents(pack)], 2)
  useEffect(() => {
    if (pack && !packInCart) track({ event: 'cross_sell_view', placement: 'panier', offer: 'pack', product: pack.handle })
  }, [pack, packInCart])
  if (!groups.length && (!pack || packInCart)) return null
  const add = (item: Product, offer: string) => {
    track({ event: 'cross_sell_add', placement: 'panier', offer, product: item.handle, value: item.price })
    addItem(item.handle, item.variants[0].sku)
  }
  return (
    <section aria-labelledby={`compat-${device.handle}`}>
      <h2 id={`compat-${device.handle}`} className="h3">Compatibles avec votre {device.title}</h2>
      {pack && !packInCart && (
        <div className="mb-4 flex flex-wrap items-center gap-4 bg-warm p-4">
          <ProductVisual product={pack} className="h-14 w-14 flex-none" />
          <p className="mb-0 flex-1">
            <strong>{pack.title}</strong>
            <span className="block text-[0.875rem]">{formatPrice(pack.price)} au lieu de {formatPrice(packListPrice(products, pack))}</span>
          </p>
          <button type="button" className="btn btn-strong btn-small" onClick={() => add(pack, 'pack')}>Ajouter le pack</button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {groups.map((group) => (
          <div key={group.id}>
            <p className="mb-2 font-bold">{group.label}</p>
            <ul className="m-0 grid list-none gap-2 p-0">
              {group.items.map((accessory) => (
                <li key={accessory.handle} className="card-o flex items-center gap-3 p-3">
                  <ProductVisual product={accessory} className="h-10 w-10 flex-none" />
                  <span className="flex-1 text-[0.875rem]">
                    <Link href={productUrl(accessory)} className="font-bold text-ink">{accessory.title}</Link>
                    <span className="block">{formatPrice(accessory.price)}</span>
                  </span>
                  <button type="button" className="btn btn-default btn-small btn-icon" onClick={() => add(accessory, 'accessoire')} aria-label={`Ajouter ${accessory.title}`}>
                    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" stroke="currentColor" strokeWidth="2"><path d="M8 2v12M2 8h12" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CartView({ banner }: { banner?: React.ReactNode }) {
  const { ready, lines } = useCart()

  if (!ready) return <p className="text-muted">Chargement du panier…</p>

  if (!lines.length) {
    return (
      <div className="card-o p-10 text-center">
        <p className="h3">Votre panier est vide</p>
        <p className="text-muted">Commencez par un forfait, ou choisissez votre prochain téléphone.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/forfaits" className="btn btn-strong">Voir les forfaits</Link>
          <Link href="/telephones" className="btn btn-default">Voir les téléphones</Link>
        </div>
      </div>
    )
  }

  const groups = new Map<string, PricedLine[]>()
  const singles: PricedLine[] = []
  for (const line of lines) {
    if (line.groupId) groups.set(line.groupId, [...(groups.get(line.groupId) ?? []), line])
    else singles.push(line)
  }

  const phones = Array.from(new Map(lines.filter((l) => l.product.kind === 'phone').map((l) => [l.handle, l.product])).values())
  const inCart = lines.map((l) => l.handle)

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="grid content-start gap-8">
        {Array.from(groups.entries()).map(([groupId, group]) => {
          const plan = group.find((l) => l.product.kind === 'plan')
          const device = group.find((l) => l.product.kind === 'phone' || l.product.kind === 'iot')
          const title = plan && device ? `${plan.product.title} + ${device.product.title}` : (device ?? plan ?? group[0]).product.title
          return (
            <section key={groupId} className="card-o px-6 pt-5" aria-label={title}>
              <h2 className="h4 mb-0">{title}</h2>
              {plan && device && device.unitPrice < device.listPrice && (
                <p className="mb-0 text-[0.875rem] text-muted">Engagement 24 mois sur le forfait en échange de la remise.</p>
              )}
              <ul className="m-0 list-none divide-y divide-[var(--bs-color-border-muted)] p-0">
                {group.map((line) => (
                  <LineRow key={line.id} line={line} />
                ))}
              </ul>
              {device && <DeviceUpsells device={device} group={group} />}
            </section>
          )
        })}

        {singles.length > 0 && (
          <section className="card-o px-6 pt-5" aria-label="Autres articles">
            <h2 className="h4 mb-0">{groups.size ? 'Autres articles' : 'Articles'}</h2>
            <ul className="m-0 list-none divide-y divide-[var(--bs-color-border-muted)] p-0">
              {singles.map((line) => (
                <div key={line.id}>
                  <LineRow line={line} />
                  {(line.product.kind === 'phone' || line.product.kind === 'iot') && <DeviceUpsells device={line} group={[line]} />}
                </div>
              ))}
            </ul>
          </section>
        )}

        {phones.map((phone) => (
          <CompatibleForDevice key={phone.handle} device={phone} inCart={inCart} />
        ))}

        {banner}
      </div>

      <CartSummary cta={{ href: '/commande', label: 'Passer commande' }} />
    </div>
  )
}
