'use client'

import Link from 'next/link'
import { type PricedLine, useCart } from '@/lib/cart'
import { compatibleAccessories, nextPlan } from '@/lib/crosssell'
import { formatPrice, productUrl } from '@/lib/format'
import { devicePrice, insurancePrice, isEligiblePlan } from '@/lib/pricing'
import { CartSummary } from './CartSummary'
import { ProductVisual } from './ProductVisual'

function LinePrice({ line }: { line: PricedLine }) {
  return (
    <div className="text-right">
      <p className="font-display text-xl font-bold">
        {formatPrice(line.unitPrice * line.quantity)}
        {line.monthly && <span className="text-sm font-bold">/mois</span>}
      </p>
      {line.unitPrice < line.listPrice && !line.monthly && (
        <p className="text-sm text-encre-soft line-through">{formatPrice(line.listPrice * line.quantity)}</p>
      )}
    </div>
  )
}

function LineRow({ line, removable = true }: { line: PricedLine; removable?: boolean }) {
  const { removeLine, setQuantity } = useCart()
  return (
    <li className="flex items-center gap-4 py-4">
      <div className="grid h-16 w-16 flex-none place-items-center rounded-2xl bg-laine">
        <ProductVisual product={line.product} color={line.variant.colorHex} className="h-14 w-14" />
      </div>
      <div className="min-w-0 flex-1">
        <Link href={productUrl(line.product)} className="font-bold hover:underline">{line.product.title}</Link>
        <p className="text-sm text-encre-soft">
          {line.variant.title !== 'Standard' && line.variant.title}
          {line.product.kind === 'plan' && `${line.product.data} en ${line.product.network}`}
          {line.planHandle && line.unitPrice < line.listPrice && `, remise forfait de ${formatPrice(line.listPrice - line.unitPrice)}`}
        </p>
        <div className="mt-1 flex items-center gap-3 text-sm">
          {line.product.kind === 'accessory' && (
            <span className="inline-flex items-center rounded-full bg-laine">
              <button type="button" className="h-8 w-8 rounded-full font-bold hover:bg-laine-deep" onClick={() => setQuantity(line.id, line.quantity - 1)} aria-label={`Retirer un ${line.product.title}`}>−</button>
              <span className="w-6 text-center font-bold" aria-live="polite">{line.quantity}</span>
              <button type="button" className="h-8 w-8 rounded-full font-bold hover:bg-laine-deep" onClick={() => setQuantity(line.id, line.quantity + 1)} aria-label={`Ajouter un ${line.product.title}`}>+</button>
            </span>
          )}
          {removable && (
            <button type="button" className="text-encre-soft underline-offset-2 hover:text-alerte hover:underline" onClick={() => removeLine(line.id)}>
              Retirer
            </button>
          )}
        </div>
      </div>
      <LinePrice line={line} />
    </li>
  )
}

/** Offres contextuelles affichées sous un appareil du panier */
function DeviceUpsells({ device, group }: { device: PricedLine; group: PricedLine[] }) {
  const { products, addInsurance, attachPlan, changePlan } = useCart()
  const planLine = group.find((l) => l.product.kind === 'plan')
  const insured = group.some((l) => l.insuresLineId === device.id)
  const offers: React.ReactNode[] = []

  if (device.product.kind === 'phone' && !insured) {
    const insurances = products.filter((p) => p.kind === 'insurance')
    offers.push(
      <div key="insurance" className="rounded-2xl bg-myrtille-50 p-4">
        <p className="font-bold">Assurer ce téléphone</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {insurances.map((insurance) => (
            <button key={insurance.handle} type="button" className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => addInsurance(device.id, insurance.handle)}>
              {insurance.title.replace('Woolnet Protect ', '')}, {formatPrice(insurancePrice(insurance, device.variant))}/mois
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
        <div key="plan" className="rounded-2xl bg-citron-50 p-4">
          <p className="font-bold">
            Avec {best.title}, ce {device.product.kind === 'phone' ? 'téléphone' : 'produit'} passe à {formatPrice(price)}
          </p>
          <p className="text-sm text-encre-soft">
            Soit {formatPrice(device.listPrice - price)} d’économie, pour {formatPrice(best.price)}/mois.
          </p>
          <button type="button" className="btn btn-primary mt-3 min-h-10 px-4 text-sm" onClick={() => attachPlan(device.id, best.handle)}>
            Ajouter {best.title}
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
          <div key="upgrade" className="rounded-2xl bg-citron-50 p-4">
            <p className="font-bold">
              Passez à {upgrade.title} : {formatPrice(extraSubsidy)} de moins sur le téléphone
            </p>
            <p className="text-sm text-encre-soft">
              {upgrade.data} au lieu de {planLine.product.data}, pour {formatPrice(extraMonthly)} de plus par mois.
            </p>
            <button type="button" className="btn btn-ghost mt-3 min-h-10 px-4 text-sm" onClick={() => changePlan(planLine.id, upgrade.handle)}>
              Passer à {upgrade.title.replace('Woolnet ', '')}
            </button>
          </div>,
        )
      }
    }
  }

  if (!offers.length) return null
  return <div className="grid gap-3 pb-4">{offers}</div>
}

export function CartView({ banner }: { banner?: React.ReactNode }) {
  const { ready, lines, products, addItem } = useCart()

  if (!ready) return <p className="text-encre-soft">Chargement du panier…</p>

  if (!lines.length) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center">
        <p className="font-display text-3xl font-bold">Votre panier est vide</p>
        <p className="mt-2 text-encre-soft">Commencez par un forfait, ou choisissez votre prochain téléphone.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/forfaits" className="btn btn-primary">Voir les forfaits</Link>
          <Link href="/telephones" className="btn btn-ghost">Voir les téléphones</Link>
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

  const devices = lines.filter((l) => l.product.kind === 'phone' || l.product.kind === 'iot').map((l) => l.product)
  const suggestions = compatibleAccessories(products, devices, lines.map((l) => l.handle)).slice(0, 4)

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="grid content-start gap-6">
        {Array.from(groups.entries()).map(([groupId, group]) => {
          const plan = group.find((l) => l.product.kind === 'plan')
          const device = group.find((l) => l.product.kind === 'phone' || l.product.kind === 'iot')
          const title = plan && device ? `Pack ${plan.product.title} + ${device.product.title}` : (plan ?? device ?? group[0]).product.title
          return (
            <section key={groupId} className="rounded-3xl bg-white px-6 pt-5" aria-label={title}>
              <h2 className="font-display text-xl font-bold">{title}</h2>
              {plan && device && device.unitPrice < device.listPrice && (
                <p className="text-sm text-encre-soft">Engagement 24 mois sur le forfait en échange de la remise.</p>
              )}
              <ul className="divide-y divide-laine-deep">
                {group.map((line) => (
                  <LineRow key={line.id} line={line} />
                ))}
              </ul>
              {device && <DeviceUpsells device={device} group={group} />}
            </section>
          )
        })}

        {singles.length > 0 && (
          <section className="rounded-3xl bg-white px-6 pt-5" aria-label="Autres articles">
            <h2 className="font-display text-xl font-bold">{groups.size ? 'Autres articles' : 'Articles'}</h2>
            <ul className="divide-y divide-laine-deep">
              {singles.map((line) => (
                <div key={line.id}>
                  <LineRow line={line} />
                  {(line.product.kind === 'phone' || line.product.kind === 'iot') && <DeviceUpsells device={line} group={[line]} />}
                </div>
              ))}
            </ul>
          </section>
        )}

        {suggestions.length > 0 && (
          <section aria-labelledby="cart-cross">
            <h2 id="cart-cross" className="text-3xl">Compatibles avec votre commande</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {suggestions.map((accessory) => (
                <li key={accessory.handle} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                  <ProductVisual product={accessory} className="h-14 w-14 flex-none" />
                  <Link href={productUrl(accessory)} className="flex-1 text-sm font-bold hover:underline">
                    {accessory.title}
                    <span className="block font-normal text-encre-soft">{formatPrice(accessory.price)}</span>
                  </Link>
                  <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => addItem(accessory.handle, accessory.variants[0].sku)} aria-label={`Ajouter ${accessory.title}`}>
                    Ajouter
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {banner}
      </div>

      <CartSummary cta={{ href: '/commande', label: 'Passer commande' }} />
    </div>
  )
}
