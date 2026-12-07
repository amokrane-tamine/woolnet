'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef } from 'react'
import { useCart } from '@/lib/cart'
import {
  connectedObjectsForPlanOnly,
  groupedAccessories,
  packContents,
  packFor,
  packListPrice,
  pairedConnectedObjects,
  recommendedPhones,
} from '@/lib/crosssell'
import { productUrl } from '@/lib/format'
import { useT } from '@/lib/locale-client'
import { insuranceName } from '@/lib/names'
import { devicePrice, installment, INSTALLMENT_MONTHS, insurancePrice } from '@/lib/pricing'
import { track } from '@/lib/track'
import type { Product } from '@/lib/types'
import { DetailsDialog } from './DetailsDialog'
import { ProductVisual } from './ProductVisual'

/**
 * Tiroir affiché après chaque ajout au panier, deuxième moment de vente
 * additionnelle après la fiche. Ce qu'il propose dépend de ce qui vient
 * d'être ajouté :
 * - un forfait : trois téléphones adaptés, remise et mensualité affichées
 *   (le téléphone au plus près du forfait), ou une montre pour qui garde
 *   son téléphone ;
 * - un téléphone : l'assurance si elle n'a pas été prise, le pack, les
 *   accessoires compatibles par usage et l'objet connecté assorti ;
 * - un accessoire : les autres usages pour le même téléphone.
 */
export function AddedDrawer() {
  const { lastAdded, dismissLastAdded, lines, products, addItem, addBundle, addInsurance, todayTotal, monthlyTotal } = useCart()
  const closeRef = useRef<HTMLButtonElement>(null)
  const { t, fp, perMonth } = useT()

  const line = lines.find((l) => l.id === lastAdded?.lineId)
  const product = line?.product

  useEffect(() => {
    if (!lastAdded) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && dismissLastAdded()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lastAdded, dismissLastAdded])

  const offers = useMemo(() => {
    const empty = { groups: [] as ReturnType<typeof groupedAccessories>, phones: [] as Product[], objects: [] as Product[], pack: undefined as Product | undefined }
    if (!product) return empty
    const inCart = lines.map((l) => l.handle)
    if (product.kind === 'phone' || product.kind === 'iot') {
      const pack = product.kind === 'phone' ? packFor(products, product) : undefined
      const packInCart = pack && inCart.includes(pack.handle)
      const exclude = [...inCart, ...(packInCart ? packContents(pack) : [])]
      return {
        groups: groupedAccessories(products, [product], [...exclude, ...packContents(pack)], 1),
        phones: [],
        objects: product.kind === 'phone' ? pairedConnectedObjects(products, product).filter((o) => !inCart.includes(o.handle)).slice(0, 1) : [],
        pack: packInCart ? undefined : pack,
      }
    }
    if (product.kind === 'plan' && product.planFor === 'phone') {
      return { ...empty, phones: recommendedPhones(products, product), objects: connectedObjectsForPlanOnly(products).slice(0, 1) }
    }
    if (product.kind === 'accessory') {
      const devices = lines.filter((l) => l.product.kind === 'phone').map((l) => l.product)
      return { ...empty, groups: groupedAccessories(products, devices, inCart, 1) }
    }
    return empty
  }, [product, products, lines])

  useEffect(() => {
    if (!product) return
    if (offers.pack) track({ event: 'cross_sell_view', placement: 'tiroir', offer: 'pack', product: offers.pack.handle })
    if (offers.phones.length) track({ event: 'cross_sell_view', placement: 'tiroir', offer: 'telephone-apres-forfait', product: product.handle })
    for (const object of offers.objects) track({ event: 'cross_sell_view', placement: 'tiroir', offer: 'objet-connecte', product: object.handle })
  }, [product, offers])

  if (!lastAdded || !line || !product) return null

  const insured = lines.some((l) => l.insuresLineId === line.id)
  const insurances = products.filter((p) => p.kind === 'insurance')
  const add = (item: Product, offer: string) => {
    track({ event: 'cross_sell_add', placement: 'tiroir', offer, product: item.handle, value: item.price })
    addItem(item.handle, item.variants[0].sku)
  }
  const watchPlan = products.find((p) => p.handle === 'option-montre')

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="added-title">
      <button type="button" aria-label={t('Fermer', 'Close')} className="absolute inset-0 bg-[var(--bs-color-overlay-backdrop)]" onClick={dismissLastAdded} tabIndex={-1} />
      <div className="drawer-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col overflow-y-auto bg-page shadow-[0_8px_8px_-2px_rgba(0,0,0,0.16)]">
        <div className="flex items-start gap-4 border-b-1 border-line-muted p-6">
          <div className="grid h-20 w-20 flex-none place-items-center bg-page-2">
            <ProductVisual product={product} color={line.variant.colorHex} className="h-16 w-16" />
          </div>
          <div className="flex-1">
            <p id="added-title" className="mb-1 flex items-center gap-2 font-bold text-positive">
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" />
              </svg>
              {t('Ajouté au panier', 'Added to basket')}
            </p>
            <p className="mb-0 text-[1.25rem] font-bold">{product.title}</p>
            <p className="mb-0 text-[0.875rem] text-muted">
              {line.variant.title !== 'Standard' && `${line.variant.title}, `}
              {line.monthly ? `${fp(line.unitPrice)}${perMonth}` : fp(line.unitPrice)}
              {line.planHandle && line.unitPrice < line.listPrice && t(` au lieu de ${fp(line.listPrice)}`, ` instead of ${fp(line.listPrice)}`)}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={dismissLastAdded} className="btn btn-minimal btn-icon btn-small" aria-label={t('Fermer', 'Close')}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>

        <div className="grid flex-1 content-start gap-8 p-6">
          {product.kind === 'phone' && !insured && !line.insuranceDeclined && (
            <section aria-labelledby="protect-title">
              <h2 id="protect-title" className="h4 mb-1">{t(`Protégez votre ${product.title}`, `Protect your ${product.title}`)}</h2>
              <p className="mb-3 text-[0.875rem] text-muted">
                {t('Écran cassé, vol : vous ne payez que la franchise au lieu de la réparation ou d’un nouveau téléphone. Prix fixé pour ce téléphone.', 'Broken screen or theft: you only pay the excess instead of the repair or a new phone. Priced for this phone.')}
              </p>
              <div className="grid gap-2">
                {insurances.map((insurance) => (
                  <div key={insurance.handle} className="grid gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      track({ event: 'cross_sell_add', placement: 'tiroir', offer: 'assurance', product: insurance.handle })
                      addInsurance(line.id, insurance.handle)
                    }}
                    className="choice items-center text-left"
                  >
                    <span className="flex-1">
                      <span className="block font-bold">{insuranceName(insurance)}</span>
                      <span className="text-[0.875rem] text-muted">{insurance.tagline}</span>
                    </span>
                    <span className="flex-none text-right font-bold">{fp(insurancePrice(insurance, line.variant))}{perMonth}</span>
                  </button>
                  <DetailsDialog product={insurance} priceLine={`${fp(insurancePrice(insurance, line.variant))}${perMonth}`} className="link link-small justify-self-end" />
                  </div>
                ))}
              </div>
            </section>
          )}
          {product.kind === 'phone' && insured && (
            <div className="alert alert-positive">
              <div className="alert-icon" />
              <p className="alert-label">{t('Votre téléphone est assuré.', 'Your phone is insured.')}</p>
            </div>
          )}

          {offers.pack && (
            <section className="bg-warm p-4" aria-labelledby="pack-title">
              <p className="tag tag-small tag-accent mb-2">{t('Prix de pack', 'Pack price')}</p>
              <h2 id="pack-title" className="h4 mb-1">{offers.pack.title}</h2>
              <p className="mb-3 text-[0.875rem]">
                {offers.pack.tagline}. {fp(offers.pack.price)} {t('au lieu de', 'instead of')} {fp(packListPrice(products, offers.pack))}.
              </p>
              <button type="button" className="btn btn-strong w-full" onClick={() => add(offers.pack!, 'pack')}>
                {t('Ajouter le pack', 'Add the pack')}
              </button>
            </section>
          )}

          {offers.groups.length > 0 && (
            <section aria-labelledby="acc-title">
              <h2 id="acc-title" className="h4 mb-3">{product.kind === 'accessory' ? t('Pour compléter', 'To go with it') : t('Compatibles avec votre appareil', 'Compatible with your device')}</h2>
              <ul className="m-0 grid list-none gap-4 p-0">
                {offers.groups.map((group) =>
                  group.items.map((accessory) => (
                    <li key={accessory.handle} className="flex items-center gap-3">
                      <ProductVisual product={accessory} className="h-12 w-12 flex-none" />
                      <span className="flex-1 text-[0.875rem]">
                        <span className="block text-muted">{t(group.label, group.labelEn)}</span>
                        <Link href={productUrl(accessory)} onClick={dismissLastAdded} className="font-bold text-ink">{accessory.title}</Link>
                        <span className="block">{fp(accessory.price)}</span>
                      </span>
                      <button type="button" className="btn btn-default btn-small" onClick={() => add(accessory, 'accessoire')} aria-label={t(`Ajouter ${accessory.title}`, `Add ${accessory.title}`)}>
                        {t('Ajouter', 'Add')}
                      </button>
                    </li>
                  )),
                )}
              </ul>
            </section>
          )}

          {offers.phones.length > 0 && (
            <section aria-labelledby="phones-title">
              <h2 id="phones-title" className="h4 mb-1">{t('Un téléphone avec ce forfait ?', 'A phone with this plan?')}</h2>
              <p className="mb-3 text-[0.875rem] text-muted">
                {(product.subsidy ?? 0) > 0
                  ? t(`Remise de ${fp(product.subsidy!)} déjà déduite, et le reste en ${INSTALLMENT_MONTHS} fois sans frais.`, `${fp(product.subsidy!)} discount already taken off, and the rest in ${INSTALLMENT_MONTHS} interest-free instalments.`)
                  : t(`Payables en ${INSTALLMENT_MONTHS} fois sans frais. Les forfaits Essentiel à Illimité ajoutent une remise.`, `Payable in ${INSTALLMENT_MONTHS} interest-free instalments. The Essential to Unlimited plans add a discount.`)}
              </p>
              <ul className="m-0 grid list-none gap-2 p-0">
                {offers.phones.map((phone) => {
                  const price = devicePrice(phone, phone.variants[0], product)
                  return (
                    <li key={phone.handle} className="choice items-center">
                      <Link
                        href={`${productUrl(phone)}?forfait=${product.handle}`}
                        onClick={() => {
                          track({ event: 'cross_sell_add', placement: 'tiroir', offer: 'telephone-apres-forfait', product: phone.handle, value: price })
                          dismissLastAdded()
                        }}
                        className="flex flex-1 items-center gap-3 text-ink no-underline"
                      >
                        <ProductVisual product={phone} className="h-12 w-12 flex-none" />
                        <span className="flex-1 font-bold">{phone.title}</span>
                        <span className="text-right text-[0.875rem]">
                          <span className="block text-[1.125rem] font-bold">{fp(price)}</span>
                          {price < phone.price && <span className="block text-muted line-through">{fp(phone.price)}</span>}
                          <span className="block">{t('ou', 'or')} {fp(installment(price))}{perMonth}</span>
                        </span>
                      </Link>
                      <DetailsDialog product={phone} priceLine={fp(price)} />
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {offers.objects.length > 0 && (
            <section aria-labelledby="objets-title">
              <h2 id="objets-title" className="h4 mb-1">
                {product.kind === 'plan' ? t('Vous gardez votre téléphone ?', 'Keeping your phone?') : t('Assortie à votre téléphone', 'Matches your phone')}
              </h2>
              {offers.objects.map((object) => {
                const plan = watchPlan && object.compatiblePlans?.includes(watchPlan.handle) ? watchPlan : undefined
                const price = devicePrice(object, object.variants[0], plan)
                return (
                  <div key={object.handle} className="choice mt-2 items-center">
                  <Link
                    href={`${productUrl(object)}${plan ? `?forfait=${plan.handle}` : ''}`}
                    onClick={() => {
                      track({ event: 'cross_sell_add', placement: 'tiroir', offer: 'objet-connecte', product: object.handle, value: price })
                      dismissLastAdded()
                    }}
                    className="flex flex-1 items-center gap-3 text-ink no-underline"
                  >
                    <ProductVisual product={object} className="h-12 w-12 flex-none" />
                    <span className="flex-1">
                      <span className="block font-bold">{object.title}</span>
                      <span className="text-[0.875rem] text-muted">
                        {plan
                          ? t(`Montre ${fp(price)}, puis ${plan.title} ${fp(plan.price)}/mois`, `Watch ${fp(price)}, then ${plan.title} ${fp(plan.price)}/month`)
                          : fp(price)}
                      </span>
                    </span>
                  </Link>
                  <DetailsDialog product={object} priceLine={fp(price)} />
                  <button
                    type="button"
                    className="btn btn-default btn-small flex-none"
                    aria-label={t(`Ajouter ${object.title}`, `Add ${object.title}`)}
                    onClick={() => {
                      track({ event: 'cross_sell_add', placement: 'tiroir', offer: 'objet-connecte', product: object.handle, value: price })
                      addBundle({ handle: object.handle, sku: object.variants[0].sku, planHandle: plan?.handle })
                    }}
                  >
                    {t('Ajouter', 'Add')}
                  </button>
                  </div>
                )
              })}
            </section>
          )}
        </div>

        <div className="sticky bottom-0 grid gap-3 border-t-1 border-line-muted bg-page p-6">
          <div className="flex justify-between text-[0.875rem]">
            <span>{t('Aujourd’hui', 'Today')}</span>
            <strong>{fp(todayTotal)}</strong>
          </div>
          {todayTotal >= 10000 && (
            <div className="flex justify-between text-[0.875rem] text-muted">
              <span>{t(`ou en ${INSTALLMENT_MONTHS} fois sans frais`, `or in ${INSTALLMENT_MONTHS} interest-free instalments`)}</span>
              <span>{fp(installment(todayTotal))}{perMonth}</span>
            </div>
          )}
          {monthlyTotal > 0 && (
            <div className="flex justify-between text-[0.875rem]">
              <span>{t('Chaque mois', 'Every month')}</span>
              <strong>{fp(monthlyTotal)}</strong>
            </div>
          )}
          <Link href="/panier" onClick={dismissLastAdded} className="btn btn-strong">
            {t('Voir le panier', 'View basket')}
          </Link>
          <button type="button" onClick={dismissLastAdded} className="btn btn-default">
            {t('Continuer mes achats', 'Continue shopping')}
          </button>
        </div>
      </div>
    </div>
  )
}
