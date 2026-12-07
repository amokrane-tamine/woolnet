'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { loosePlanFor, type PricedLine, useCart } from '@/lib/cart'
import { groupedAccessories, nextPlan, packContents, packFor, packListPrice } from '@/lib/crosssell'
import { productUrl } from '@/lib/format'
import { useT } from '@/lib/locale-client'
import { insuranceName, planName } from '@/lib/names'
import { commitmentMonths, devicePrice, insurancePrice, isEligiblePlan } from '@/lib/pricing'
import { track } from '@/lib/track'
import type { Product } from '@/lib/types'
import { CartSummary } from './CartSummary'
import { DetailsDialog } from './DetailsDialog'
import { ProductVisual } from './ProductVisual'

function LinePrice({ line }: { line: PricedLine }) {
  const { fp, perMonth } = useT()
  return (
    <div className="text-right">
      <p className="mb-0 text-[1.25rem] font-bold">
        {fp(line.unitPrice * line.quantity)}
        {line.monthly && <span className="text-[0.875rem]">{perMonth}</span>}
      </p>
      {line.unitPrice < line.listPrice && !line.monthly && (
        <p className="mb-0 text-[0.875rem] text-muted line-through">{fp(line.listPrice * line.quantity)}</p>
      )}
    </div>
  )
}

function LineRow({ line }: { line: PricedLine }) {
  const { removeLine, setQuantity } = useCart()
  const { t, fp } = useT()
  return (
    <li className="flex items-center gap-4 py-4">
      <div className="grid h-16 w-16 flex-none place-items-center bg-page-2">
        <ProductVisual product={line.product} color={line.variant.colorHex} className="h-14 w-14" />
      </div>
      <div className="min-w-0 flex-1">
        <Link href={productUrl(line.product)} className="font-bold text-ink">{line.product.title}</Link>
        <p className="mb-0 text-[0.875rem] text-muted">
          {line.variant.title !== 'Standard' && line.variant.title}
          {line.product.kind === 'plan' && [line.product.data, line.product.planFor === 'phone' ? line.product.network : ''].filter(Boolean).join(' ')}
          {line.planHandle && line.unitPrice < line.listPrice && t(`, remise forfait de ${fp(line.listPrice - line.unitPrice)}`, `, ${fp(line.listPrice - line.unitPrice)} plan discount`)}
        </p>
        <div className="mt-1 flex items-center gap-3 text-[0.875rem]">
          {line.product.kind === 'accessory' && (
            <span className="inline-flex items-center border-1 border-line">
              <button type="button" className="h-10 w-10 border-0 bg-transparent font-bold text-ink hover:bg-surface-2" onClick={() => setQuantity(line.id, line.quantity - 1)} aria-label={t(`Retirer un ${line.product.title}`, `Remove one ${line.product.title}`)}>−</button>
              <span className="w-8 text-center font-bold" aria-live="polite">{line.quantity}</span>
              <button type="button" className="h-10 w-10 border-0 bg-transparent font-bold text-ink hover:bg-surface-2" onClick={() => setQuantity(line.id, line.quantity + 1)} aria-label={t(`Ajouter un ${line.product.title}`, `Add one ${line.product.title}`)}>+</button>
            </span>
          )}
          <button type="button" className="link link-small" onClick={() => removeLine(line.id)}>
            {t('Retirer', 'Remove')}
          </button>
        </div>
      </div>
      <LinePrice line={line} />
    </li>
  )
}

/** Offres contextuelles affichées sous un appareil du panier : assurance argumentée, forfait, montée en gamme */
function DeviceUpsells({ device, group }: { device: PricedLine; group: PricedLine[] }) {
  const { products, lines, addInsurance, attachPlan, attachExistingPlan, changePlan } = useCart()
  const { t, fp, perMonth } = useT()
  const planLine = group.find((l) => l.product.kind === 'plan')
  // Forfait déjà au panier mais seul dans son bloc : on propose de l'associer, pas d'en ajouter un second
  const loosePlan = planLine ? undefined : loosePlanFor(lines, device.product)
  const insured = group.some((l) => l.insuresLineId === device.id)
  const offers: React.ReactNode[] = []

  if (device.product.kind === 'phone' && !insured) {
    const insurances = products.filter((p) => p.kind === 'insurance')
    offers.push(
      <div key="insurance" className="bg-warm p-4">
        <p className="mb-1 font-bold">{t('Ce téléphone n’est pas assuré', 'This phone is not insured')}</p>
        <p className="mb-3 text-[0.875rem]">{t('En cas d’écran cassé ou de vol, vous ne payez que la franchise au lieu de la réparation ou d’un nouveau téléphone.', 'If the screen breaks or the phone is stolen, you only pay the excess instead of the repair or a new phone.')}</p>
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
              {insuranceName(insurance)}, {fp(insurancePrice(insurance, device.variant))}{perMonth}
            </button>
          ))}
        </div>
      </div>,
    )
  }

  if (!planLine && loosePlan) {
    const price = devicePrice(device.product, device.variant, loosePlan.product)
    offers.push(
      <div key="attach" className="bg-page-2 p-4">
        <p className="mb-1 font-bold">
          {t(
            `Votre ${loosePlan.product.title} est déjà dans le panier : associez-le à ce ${device.product.kind === 'phone' ? 'téléphone' : 'produit'}`,
            `Your ${loosePlan.product.title} is already in your basket: link it to this ${device.product.kind === 'phone' ? 'phone' : 'device'}`,
          )}
        </p>
        <p className="mb-3 text-[0.875rem] text-muted">
          {t(
            price < device.listPrice
              ? `Le prix passe à ${fp(price)} au lieu de ${fp(device.listPrice)}. Pas de second forfait, le vôtre reste à ${fp(loosePlan.product.price)}/mois.`
              : `Ils seront regroupés, sans second forfait. Le vôtre reste à ${fp(loosePlan.product.price)}/mois.`,
            price < device.listPrice
              ? `The price drops to ${fp(price)} instead of ${fp(device.listPrice)}. No second plan: yours stays at ${fp(loosePlan.product.price)}/month.`
              : `They'll be grouped together, with no second plan. Yours stays at ${fp(loosePlan.product.price)}/month.`,
          )}
        </p>
        <button
          type="button"
          className="btn btn-strong btn-small"
          onClick={() => {
            track({ event: 'cross_sell_add', placement: 'panier', offer: 'associer-forfait', product: loosePlan.handle })
            attachExistingPlan(device.id, loosePlan.id)
          }}
        >
          {t(`Associer mon ${loosePlan.product.title}`, `Link my ${loosePlan.product.title}`)}
        </button>
      </div>,
    )
  } else if (!planLine) {
    const plans = products.filter((p) => p.kind === 'plan' && isEligiblePlan(device.product, p))
    const best = plans.find((p) => p.popular) ?? plans[plans.length - 1]
    if (best) {
      const price = devicePrice(device.product, device.variant, best)
      offers.push(
        <div key="plan" className="bg-page-2 p-4">
          <p className="mb-1 font-bold">
            {t(
              `Avec le ${best.title}, ce ${device.product.kind === 'phone' ? 'téléphone' : 'produit'} passe à ${fp(price)}`,
              `With the ${best.title}, this ${device.product.kind === 'phone' ? 'phone' : 'device'} drops to ${fp(price)}`,
            )}
          </p>
          <p className="mb-3 text-[0.875rem] text-muted">
            {t(`Soit ${fp(device.listPrice - price)} d’économie, pour ${fp(best.price)}/mois.`, `That is ${fp(device.listPrice - price)} off, for ${fp(best.price)}/month.`)}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="btn btn-strong btn-small" onClick={() => attachPlan(device.id, best.handle)}>
              {t(`Ajouter le ${best.title}`, `Add the ${best.title}`)}
            </button>
            <DetailsDialog product={best} priceLine={`${fp(best.price)}${perMonth}`} />
          </div>
        </div>,
      )
    }
  } else {
    const devicePlans = products.filter((p) => p.kind === 'plan' && isEligiblePlan(device.product, p))
    if (devicePlans.length > 1) {
      offers.push(
        <div key="change" className="flex flex-wrap items-center gap-3 text-[0.875rem]">
          <label htmlFor={`plan-${device.id}`} className="font-bold">{t('Changer de forfait', 'Change plan')}</label>
          <select
            id={`plan-${device.id}`}
            className="border-1 border-line bg-page px-2 py-1"
            value={planLine.handle}
            onChange={(event) => changePlan(planLine.id, event.target.value)}
          >
            {devicePlans.map((p) => (
              <option key={p.handle} value={p.handle}>{p.title} · {fp(p.price)}{perMonth}</option>
            ))}
          </select>
        </div>,
      )
    }
    const linkedDiscount = device.listPrice - devicePrice(device.product, device.variant, planLine.product)
    if (!device.planHandle && linkedDiscount > 0) {
      offers.push(
        <div key="discount" className="bg-page-2 p-4">
          <p className="mb-1 font-bold">
            {t(`Profitez de ${fp(linkedDiscount)} de remise avec votre ${planLine.product.title}`, `Get ${fp(linkedDiscount)} off with your ${planLine.product.title}`)}
          </p>
          <p className="mb-3 text-[0.875rem] text-muted">
            {t(`En échange d’un engagement de ${commitmentMonths(device.product)} mois sur le forfait.`, `In return for a ${commitmentMonths(device.product)}-month commitment on the plan.`)}
          </p>
          <button type="button" className="btn btn-strong btn-small" onClick={() => attachExistingPlan(device.id, planLine.id)}>
            {t('Appliquer la remise', 'Apply the discount')}
          </button>
        </div>,
      )
    }
    if (device.unitPrice < device.listPrice) {
      offers.push(
        <div key="linked" className="alert alert-positive">
          <div className="alert-icon"><p className="visually-hidden">{t('Info', 'Info')}</p></div>
          <p className="alert-label">
            {t(
              `${planLine.product.title} associé : remise de ${fp(device.listPrice - device.unitPrice)} appliquée.`,
              `${planLine.product.title} linked: ${fp(device.listPrice - device.unitPrice)} discount applied.`,
            )}
          </p>
        </div>,
      )
    }
    const upgrade = device.planHandle ? nextPlan(products, planLine.product) : undefined
    if (upgrade && isEligiblePlan(device.product, upgrade)) {
      const extraMonthly = upgrade.price - planLine.product.price
      const extraSubsidy = (upgrade.subsidy ?? 0) - (planLine.product.subsidy ?? 0)
      if (extraSubsidy > 0) {
        offers.push(
          <div key="upgrade" className="bg-page-2 p-4">
            <p className="mb-1 font-bold">{t(`Passez au ${upgrade.title} : ${fp(extraSubsidy)} de moins sur le téléphone`, `Move up to the ${upgrade.title}: ${fp(extraSubsidy)} less on the phone`)}</p>
            <p className="mb-3 text-[0.875rem] text-muted">
              {t(`${upgrade.data} au lieu de ${planLine.product.data}, pour ${fp(extraMonthly)} de plus par mois.`, `${upgrade.data} instead of ${planLine.product.data}, for ${fp(extraMonthly)} more per month.`)}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button type="button" className="btn btn-default btn-small" onClick={() => changePlan(planLine.id, upgrade.handle)}>
                {t(`Passer à ${planName(upgrade)}`, `Switch to ${planName(upgrade)}`)}
              </button>
              <DetailsDialog product={upgrade} priceLine={`${fp(upgrade.price)}${perMonth}`} />
            </div>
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
  const { t, fp } = useT()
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
      <h2 id={`compat-${device.handle}`} className="h3">{t(`Compatibles avec votre ${device.title}`, `Compatible with your ${device.title}`)}</h2>
      {pack && !packInCart && (
        <div className="mb-4 flex flex-wrap items-center gap-4 bg-warm p-4">
          <ProductVisual product={pack} className="h-14 w-14 flex-none" />
          <p className="mb-0 flex-1">
            <strong>{pack.title}</strong>
            <span className="block text-[0.875rem]">{fp(pack.price)} {t('au lieu de', 'instead of')} {fp(packListPrice(products, pack))}</span>
          </p>
          <button type="button" className="btn btn-strong btn-small" onClick={() => add(pack, 'pack')}>{t('Ajouter le pack', 'Add the pack')}</button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {groups.map((group) => (
          <div key={group.id}>
            <p className="mb-2 font-bold">{t(group.label, group.labelEn)}</p>
            <ul className="m-0 grid list-none gap-2 p-0">
              {group.items.map((accessory) => (
                <li key={accessory.handle} className="card-o flex items-center gap-3 p-3">
                  <ProductVisual product={accessory} className="h-10 w-10 flex-none" />
                  <span className="flex-1 text-[0.875rem]">
                    <Link href={productUrl(accessory)} className="font-bold text-ink">{accessory.title}</Link>
                    <span className="block">{fp(accessory.price)}</span>
                  </span>
                  <button type="button" className="btn btn-default btn-small btn-icon" onClick={() => add(accessory, 'accessoire')} aria-label={t(`Ajouter ${accessory.title}`, `Add ${accessory.title}`)}>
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
  const { t } = useT()

  if (!ready) return <p className="text-muted">{t('Chargement du panier…', 'Loading your basket…')}</p>

  if (!lines.length) {
    return (
      <div className="card-o p-10 text-center">
        <p className="h3">{t('Votre panier est vide', 'Your basket is empty')}</p>
        <p className="text-muted">{t('Commencez par un forfait, ou choisissez votre prochain téléphone.', 'Start with a plan, or choose your next phone.')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/forfaits" className="btn btn-strong">{t('Voir les forfaits', 'See plans')}</Link>
          <Link href="/telephones" className="btn btn-default">{t('Voir les téléphones', 'See phones')}</Link>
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
                <p className="mb-0 text-[0.875rem] text-muted">{t('Engagement 24 mois sur le forfait en échange de la remise.', '24-month commitment on the plan in return for the discount.')}</p>
              )}
              {plan && device && device.unitPrice === device.listPrice && (
                <p className="mb-0 text-[0.875rem] text-muted">{t('Appareil au prix normal, forfait sans engagement.', 'Device at full price, plan with no commitment.')}</p>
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
          <section className="card-o px-6 pt-5" aria-label={t('Autres articles', 'Other items')}>
            <h2 className="h4 mb-0">{groups.size ? t('Autres articles', 'Other items') : t('Articles', 'Items')}</h2>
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

      <CartSummary cta={{ href: '/commande', label: t('Passer commande', 'Checkout') }} />
    </div>
  )
}
