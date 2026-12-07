'use client'

import { track as amplitudeTrack } from '@amplitude/unified'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { loosePlanFor, useCart } from '@/lib/cart'
import { groupedAccessories, packContents, packFor, packListPrice } from '@/lib/crosssell'
import { useT } from '@/lib/locale-client'
import { insuranceName } from '@/lib/names'
import {
  canPayInInstallments,
  commitmentMonths,
  devicePrice,
  installment,
  INSTALLMENT_MONTHS,
  insurancePrice,
  isEligiblePlan,
  type PaymentChoice,
  paymentAvailable,
} from '@/lib/pricing'
import { track } from '@/lib/track'
import type { Product } from '@/lib/types'
import { DetailsDialog } from './DetailsDialog'
import { Price } from './Price'
import { ProductVisual } from './ProductVisual'
import { Stars } from './Stars'
import { TradeInEstimator } from './TradeInEstimator'

/**
 * Configurateur d'un téléphone ou d'un objet connecté.
 *
 * Bonnes pratiques de vente additionnelle appliquées à l'étape du choix :
 * - prix avec et sans forfait visibles en même temps, remise affichée ;
 * - reprise de l'ancien téléphone estimée ici et déduite du prix montré ;
 * - assurance au choix du téléphone, expliquée par ce qu'elle change
 *   (sans et avec), avec un choix actif : rien n'est pré-coché et le
 *   client doit répondre, une alerte le lui rappelle près du bouton ;
 * - accessoires qui vont avec, en trois groupes courts et un pack ;
 * - paiement en 4, 12 ou 24 fois sans frais, avec Klarna, PayPal ou Orange.
 * Chaque forfait, assurance et accessoire a son « Voir plus ».
 */
export function DeviceConfigurator({
  product,
  plans,
  insurances,
  products,
  initialPlan,
}: {
  product: Product
  plans: Product[]
  insurances: Product[]
  products: Product[]
  initialPlan?: string
}) {
  const { addBundle, tradeIn, setPayment, dismissLastAdded, lines, ready } = useCart()
  const { t, fp, perMonth } = useT()
  const router = useRouter()
  const isPhone = product.kind === 'phone'
  const isWatch = product.handle.includes('watch')
  const deviceWord = isPhone ? t('Téléphone', 'Phone') : isWatch ? t('Montre', 'Watch') : t('Appareil', 'Device')
  const eligiblePlans = plans.filter((plan) => isEligiblePlan(product, plan))
  const defaultPlan =
    eligiblePlans.find((plan) => plan.handle === initialPlan) ?? eligiblePlans.find((plan) => plan.popular) ?? eligiblePlans[0]

  const storages = Array.from(new Set(product.variants.map((v) => v.storage).filter(Boolean))) as string[]
  const colors = Array.from(new Map(product.variants.filter((v) => v.color).map((v) => [v.color!, v.colorHex])).entries())

  const [storage, setStorage] = useState(product.variants[0].storage)
  const [color, setColor] = useState(product.variants[0].color)
  const [withPlan, setWithPlan] = useState(Boolean(defaultPlan))
  const [planHandle, setPlanHandle] = useState(defaultPlan?.handle)
  // Choix actif : null tant que le client n'a pas répondu, '' pour « sans assurance »
  const [insuranceHandle, setInsuranceHandle] = useState<string | null>(null)
  const [insuranceError, setInsuranceError] = useState(false)
  const [extras, setExtras] = useState<string[]>([])
  const insuranceRef = useRef<HTMLFieldSetElement>(null)

  // Forfait déjà pris (par exemple depuis la page des forfaits) : il est
  // présélectionné, puis rattaché à cet appareil au lieu d'être ajouté une seconde fois
  const loosePlan = ready ? loosePlanFor(lines, product) : undefined
  const loosePlanHandle = loosePlan?.handle
  useEffect(() => {
    if (!loosePlanHandle) return
    setWithPlan(true)
    setPlanHandle(loosePlanHandle)
  }, [loosePlanHandle])
  // Parti d'un forfait : on ne propose que ce forfait et les forfaits supérieurs,
  // présentés comme une montée en gamme. Descendre reste possible depuis le panier.
  const offeredPlans = loosePlan
    ? [loosePlan.product, ...eligiblePlans.filter((p) => p.handle !== loosePlan.handle && p.price > loosePlan.product.price)]
    : eligiblePlans
  // Un forfait sans remise pour cet appareil (Mini) : « le garder » et « prix normal » reviennent au même
  const looseGivesDiscount = loosePlan ? isEligiblePlan(product, loosePlan.product) : false

  const variant = useMemo(
    () =>
      product.variants.find((v) => (!storage || v.storage === storage) && (!color || v.color === color)) ??
      product.variants.find((v) => v.color === color) ??
      product.variants[0],
    [product.variants, storage, color],
  )
  const plan = withPlan ? [...eligiblePlans, ...(loosePlan ? [loosePlan.product] : [])].find((p) => p.handle === planHandle) : undefined
  const insurance = insurances.find((i) => i.handle === insuranceHandle)
  const pack = packFor(products, product)
  const groups = groupedAccessories(products, [product], packContents(pack), 2)
  const extraProducts = extras.map((handle) => products.find((p) => p.handle === handle)).filter(Boolean) as Product[]

  const devicePriceToday = devicePrice(product, variant, plan)
  const extrasTotal = extraProducts.reduce((sum, p) => sum + p.price, 0)
  const today = devicePriceToday + extrasTotal
  const monthly = (plan?.price ?? 0) + (insurance ? insurancePrice(insurance, variant) : 0)
  const outOfStock = variant.stock === 0
  const lowStock = (variant.stock ?? 99) < 8
  const tradeInValue = isPhone && tradeIn ? tradeIn.value : 0
  const cheapestInsurance = insurances.length ? Math.min(...insurances.map((i) => insurancePrice(i, variant))) : 0
  const needsInsuranceChoice = isPhone && insurances.length > 0 && insuranceHandle === null

  useEffect(() => {
    if (pack) track({ event: 'cross_sell_view', placement: 'fiche', offer: 'pack', product: pack.handle })
    if (isPhone && insurances.length) track({ event: 'cross_sell_view', placement: 'fiche', offer: 'assurance', product: product.handle })
  }, [pack, isPhone, insurances.length, product.handle])

  const isAvailable = (s?: string, c?: string) => product.variants.some((v) => (!s || v.storage === s) && (!c || v.color === c))
  const toggleExtra = (handle: string) => setExtras((current) => (current.includes(handle) ? current.filter((h) => h !== handle) : [...current, handle]))

  const chooseInsurance = (handle: string) => {
    setInsuranceHandle(handle)
    setInsuranceError(false)
    track({ event: 'insurance_choice', placement: 'fiche', choice: handle || 'sans', product: product.handle })
  }

  /** Ajoute au panier ; renvoie false si le choix d'assurance manque */
  const submit = (payment?: PaymentChoice) => {
    if (needsInsuranceChoice) {
      setInsuranceError(true)
      insuranceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return false
    }
    for (const extra of extraProducts) track({ event: 'cross_sell_add', placement: 'fiche', offer: extra.bundle ? 'pack' : 'accessoire', product: extra.handle, value: extra.price })
    track({ event: 'add_to_cart', product: product.handle, value: today })
    amplitudeTrack('add_to_cart')
    if (payment) setPayment(payment)
    addBundle({
      handle: product.handle,
      sku: variant.sku,
      planHandle: plan?.handle,
      existingPlanLineId: loosePlan?.id,
      insuranceHandle: insurance?.handle,
      insuranceDeclined: insuranceHandle === '',
      accessories: extraProducts.map((p) => ({ handle: p.handle, sku: p.variants[0].sku })),
    })
    setExtras([])
    return true
  }

  const payWith = (choice: PaymentChoice) => {
    track({ event: 'payment_choice', placement: 'fiche', choice: `${choice.plan}-${choice.provider}`, product: product.handle })
    if (!submit(choice)) return
    // On va droit au paiement : le tiroir d'ajout n'a pas lieu de s'ouvrir
    dismissLastAdded()
    router.push('/commande')
  }

  const payOptions: { choice: PaymentChoice; label: string }[] = [
    { choice: { plan: '4x', provider: 'klarna' }, label: 'Klarna' },
    { choice: { plan: '4x', provider: 'paypal' }, label: 'PayPal' },
    { choice: { plan: '12x', provider: 'klarna' }, label: 'Klarna' },
  ]

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_30rem]">
      <div className="lg:sticky lg:top-36 lg:self-start">
        <div className="relative grid aspect-square place-items-center bg-page-2">
          <ProductVisual product={product} color={variant.colorHex} className="h-3/4 w-3/4" />
          {product.webExclusive && <p className="tag tag-accent absolute left-4 top-4 m-0">{product.webExclusive}</p>}
        </div>
      </div>

      <div>
        {product.brand && <p className="mb-1 font-bold text-muted">{product.brand}</p>}
        <h1 className="h1 mb-2">{product.title}</h1>
        <p className="lead mb-2 text-muted">{product.tagline}</p>
        <Stars rating={product.rating} reviews={product.reviews} />

        {storages.length > 1 && (
          <fieldset className="mt-8">
            <legend className="filter-title">{t('Stockage', 'Storage')}</legend>
            <div className="flex flex-wrap gap-2">
              {storages.map((s) => (
                <label key={s} className="choice min-w-28 justify-center">
                  <input type="radio" name="storage" checked={storage === s} onChange={() => setStorage(s)} />
                  <span className="font-bold">{s}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {colors.length > 0 && (
          <fieldset className="mt-6">
            <legend className="filter-title">
              {t('Coloris : ', 'Colour: ')}<span className="font-normal">{color}</span>
            </legend>
            <div className="flex flex-wrap gap-4">
              {colors.map(([name, hex]) => {
                const available = isAvailable(storage, name)
                return (
                  <label key={name} className={`cursor-pointer ${available ? '' : 'opacity-30'}`} title={name}>
                    <input type="radio" name="color" className="visually-hidden" checked={color === name} disabled={!available} onChange={() => setColor(name)} />
                    <span className="swatch" style={{ background: hex }} />
                    <span className="visually-hidden">{name}{available ? '' : t(', indisponible', ', unavailable')}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {eligiblePlans.length > 0 && (!loosePlan || looseGivesDiscount) && (
          <fieldset className="mt-8">
            <legend className="filter-title">{t('Comment souhaitez-vous l’acheter ?', 'How would you like to buy it?')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="mode" checked={withPlan} onChange={() => setWithPlan(true)} />
                <span>
                  {loosePlan ? (
                    <>
                      <span className="block font-bold">{t(`Avec mon ${loosePlan.product.title}`, `With my ${loosePlan.product.title}`)}</span>
                      <span className="text-[0.875rem] text-muted">
                        {deviceWord} {t('à', 'at')} {fp(devicePrice(product, variant, loosePlan.product))}
                        {(loosePlan.product.subsidy ?? 0) > 0 && t(`, engagement ${commitmentMonths(product)} mois`, `, ${commitmentMonths(product)}-month commitment`)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block font-bold">{isPhone ? t('Avec un forfait', 'With a plan') : t('Avec son option', 'With its option')}</span>
                      <span className="text-[0.875rem] text-muted">
                        {deviceWord} {t('dès', 'from')} {fp(Math.min(...eligiblePlans.map((p) => devicePrice(product, variant, p))))}
                        {!isPhone && <>, {t('option dès', 'option from')} {fp(Math.min(...eligiblePlans.map((p) => p.price)))}{perMonth}</>}
                      </span>
                    </>
                  )}
                </span>
              </label>
              <label className="choice">
                <input type="radio" name="mode" checked={!withPlan} onChange={() => setWithPlan(false)} />
                <span>
                  {loosePlan ? (
                    <>
                      <span className="block font-bold">{t(`${deviceWord} au prix normal`, `${deviceWord} at full price`)}</span>
                      <span className="text-[0.875rem] text-muted">
                        {fp(variant.price)}, {t(`votre ${loosePlan.product.title} reste sans engagement`, `your ${loosePlan.product.title} stays commitment-free`)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block font-bold">{isPhone ? t('Seul, sans forfait', 'On its own, no plan') : t('Seul, sans option', 'On its own, no option')}</span>
                      <span className="text-[0.875rem] text-muted">{deviceWord}{t(' : ', ': ')}{fp(variant.price)}</span>
                    </>
                  )}
                </span>
              </label>
            </div>
            {loosePlan && !withPlan && (
              <p className="mb-0 mt-2 text-[0.875rem] text-muted" role="status">
                {t(
                  `Votre ${loosePlan.product.title} reste dans votre panier avec ce ${isPhone ? 'téléphone' : 'produit'}, sans remise et sans engagement.`,
                  `Your ${loosePlan.product.title} stays in your basket with this ${isPhone ? 'phone' : 'device'}, with no discount and no commitment.`,
                )}
              </p>
            )}
          </fieldset>
        )}

        {withPlan && offeredPlans.length > 0 && (
          <fieldset className="mt-6">
            <legend className="filter-title">
              {loosePlan && offeredPlans.length > 1
                ? t('Gardez votre forfait, ou passez au-dessus', 'Keep your plan, or move up')
                : isPhone ? t('Votre forfait', 'Your plan') : t('Votre option', 'Your option')}
            </legend>
            <div className="grid gap-2">
              {offeredPlans.map((p) => (
                <div key={p.handle} className="choice items-center">
                  <input id={`plan-${p.handle}`} type="radio" name="plan" checked={planHandle === p.handle} onChange={() => setPlanHandle(p.handle)} />
                  <label htmlFor={`plan-${p.handle}`} className="flex flex-1 cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span>
                      <span className="flex flex-wrap items-center gap-2 font-bold">
                        {p.title}
                        {p.handle === loosePlanHandle ? (
                          <span className="tag tag-small tag-positive">{t('Dans votre panier', 'In your basket')}</span>
                        ) : (
                          p.popular && <span className="tag tag-small tag-accent">{t('Le plus choisi', 'Most popular')}</span>
                        )}
                      </span>
                      <span className="block text-[0.875rem]">
                        <strong>{fp(p.price)}{perMonth}</strong>
                        <span className="text-muted"> · {p.data}{p.planFor === 'phone' && p.network ? ` ${p.network}` : ''}</span>
                      </span>
                      {loosePlan && p.handle !== loosePlan.handle && (
                        <span className="block text-[0.875rem] font-bold text-positive">
                          {t(
                            `+${fp(p.price - loosePlan.product.price)}/mois, ${fp(devicePrice(product, variant, loosePlan.product) - devicePrice(product, variant, p))} de remise en plus`,
                            `+${fp(p.price - loosePlan.product.price)}/month, ${fp(devicePrice(product, variant, loosePlan.product) - devicePrice(product, variant, p))} more off`,
                          )}
                        </span>
                      )}
                    </span>
                    <span className="text-right text-[0.875rem]">
                      <span className="block text-muted">{deviceWord}</span>
                      <span className="block text-[1.125rem] font-bold">{fp(devicePrice(product, variant, p))}</span>
                      {(p.subsidy ?? 0) > 0 && <span className="block font-bold text-positive">−{fp(p.subsidy ?? 0)}</span>}
                    </span>
                  </label>
                  <DetailsDialog product={p} priceLine={`${fp(p.price)}${perMonth}`} />
                </div>
              ))}
            </div>
            {loosePlan && plan && (
              <div className="alert alert-info mt-3" role="status">
                <div className="alert-icon"><p className="visually-hidden">{t('Info', 'Info')}</p></div>
                <p className="alert-label">
                  {plan.handle === loosePlan.handle
                    ? t(
                        `Votre ${loosePlan.product.title} est déjà dans votre panier : il sera associé à ce ${isPhone ? 'téléphone' : 'produit'}, sans second forfait.`,
                        `Your ${loosePlan.product.title} is already in your basket: it will be linked to this ${isPhone ? 'phone' : 'device'}, with no second plan.`,
                      )
                    : t(
                        `Le ${loosePlan.product.title} de votre panier sera remplacé par le ${plan.title}.`,
                        `The ${loosePlan.product.title} in your basket will be replaced by the ${plan.title}.`,
                      )}
                </p>
              </div>
            )}
          </fieldset>
        )}

        {isPhone && <TradeInEstimator phonePrice={devicePriceToday} />}

        {isPhone && insurances.length > 0 && (
          <fieldset ref={insuranceRef} className="mt-8 scroll-mt-40" aria-describedby="assurance-arg" data-guide="insurance-choice">
            <legend className="filter-title">{t(`Voulez-vous assurer votre ${product.title} ?`, `Would you like to insure your ${product.title}?`)}</legend>
            <div id="assurance-arg" className="mb-3 grid border-1 border-line-muted text-[0.875rem] sm:grid-cols-2">
              <div className="p-4">
                <p className="mb-2 font-bold">{t('Sans assurance', 'Without insurance')}</p>
                <ul className="m-0 grid gap-2 ps-4">
                  <li>{t('Écran cassé : la réparation est à vos frais, souvent plusieurs centaines d’euros', 'Broken screen: you pay for the repair, often several hundred euros')}</li>
                  <li>{t('Vol ou perte : un nouveau téléphone à racheter', 'Theft or loss: a new phone to buy')}</li>
                </ul>
              </div>
              <div className="bg-positive-bg p-4">
                <p className="mb-2 font-bold">{t('Avec l’assurance', 'With insurance')}</p>
                <ul className="m-0 grid gap-2 ps-4">
                  <li>{t('Réparation ou remplacement, vous ne payez que la franchise', 'Repair or replacement, you only pay the excess')}</li>
                  <li>{t('Avec Casse + Vol : un nouveau téléphone livré en 24 h', 'With Damage + Theft: a new phone delivered within 24 h')}</li>
                </ul>
                <p className="mb-0 mt-2 font-bold">{t('Dès', 'From')} {fp(cheapestInsurance)}{perMonth}, {t('prix fixé pour ce téléphone', 'priced for this phone')}</p>
              </div>
            </div>
            <div className="grid gap-2">
              {insurances.map((i) => (
                <div key={i.handle} className="choice items-center">
                  <input id={`ins-${i.handle}`} type="radio" name="insurance" checked={insuranceHandle === i.handle} onChange={() => chooseInsurance(i.handle)} />
                  <label htmlFor={`ins-${i.handle}`} className="flex flex-1 cursor-pointer flex-wrap items-center justify-between gap-x-4">
                    <span>
                      <span className="flex flex-wrap items-center gap-2 font-bold">
                        {insuranceName(i)}
                        {i.recommended && <span className="tag tag-small tag-accent">{t('Recommandée', 'Recommended')}</span>}
                      </span>
                      <span className="text-[0.875rem] text-muted">{i.highlights?.join(', ')}</span>
                    </span>
                    <span className="font-bold">{fp(insurancePrice(i, variant))}{perMonth}</span>
                  </label>
                  <DetailsDialog product={i} priceLine={`${fp(insurancePrice(i, variant))}${perMonth}`} />
                </div>
              ))}
              <label className="choice items-center">
                <input type="radio" name="insurance" checked={insuranceHandle === ''} onChange={() => chooseInsurance('')} />
                <span className="flex-1 font-bold">{t('Non, je ne l’assure pas', 'No, I won’t insure it')}</span>
              </label>
            </div>
            {insuranceError && (
              <div className="alert alert-negative mt-3" role="alert">
                <div className="alert-icon"><p className="visually-hidden">{t('Erreur', 'Error')}</p></div>
                <p className="alert-label">{t('Choisissez une assurance, ou « Non », pour ajouter le téléphone au panier.', 'Choose an insurance option, or “No”, to add the phone to your basket.')}</p>
              </div>
            )}
            {insuranceHandle === '' && (
              <p className="mb-0 mt-2 text-[0.875rem] text-muted">{t('Vous pourrez encore l’assurer dans les 30 jours après la livraison.', 'You can still insure it within 30 days of delivery.')}</p>
            )}
            <p className="mb-0 mt-2 text-[0.875rem] text-muted">{t('Facultative, résiliable chaque mois après 12 mois.', 'Optional, cancel any month after 12 months.')}</p>
          </fieldset>
        )}

        {(pack || groups.length > 0) && (
          <fieldset className="mt-8" data-guide="accessories">
            <legend className="filter-title">{isPhone ? t('À ajouter avec votre téléphone', 'Add with your phone') : t('À ajouter avec votre appareil', 'Add with your device')}</legend>
            <p className="mb-3 text-[0.875rem] text-muted">{t('Uniquement des accessoires compatibles, payables en plusieurs fois avec l’appareil.', 'Only compatible accessories, payable in instalments with your device.')}</p>
            {pack && (
              <div className="choice mb-3 items-center">
                <input id={`acc-${pack.handle}`} type="checkbox" checked={extras.includes(pack.handle)} onChange={() => toggleExtra(pack.handle)} />
                <label htmlFor={`acc-${pack.handle}`} className="flex flex-1 cursor-pointer items-center gap-3">
                  <ProductVisual product={pack} className="h-12 w-12 flex-none" />
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-bold">
                      {pack.title}
                      <span className="tag tag-small tag-accent">{t('Prix de pack', 'Pack price')}</span>
                    </span>
                    <span className="text-[0.875rem] text-muted">{pack.tagline}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-bold">{fp(pack.price)}</span>
                    <span className="text-[0.875rem] text-muted line-through">{fp(packListPrice(products, pack))}</span>
                  </span>
                </label>
                <DetailsDialog product={pack} priceLine={fp(pack.price)} />
              </div>
            )}
            <div className="grid gap-4">
              {groups.map((group) => (
                <div key={group.id}>
                  <p className="mb-1 text-[0.875rem] font-bold">{t(group.label, group.labelEn)}</p>
                  <div className="grid gap-2">
                    {group.items.map((item) => (
                      <div key={item.handle} className="choice items-center">
                        <input id={`acc-${item.handle}`} type="checkbox" checked={extras.includes(item.handle)} onChange={() => toggleExtra(item.handle)} />
                        <label htmlFor={`acc-${item.handle}`} className="flex flex-1 cursor-pointer items-center gap-3">
                          <ProductVisual product={item} className="h-10 w-10 flex-none" />
                          <span className="flex-1 text-[0.875rem] font-bold">{item.title}</span>
                          <span className="font-bold">{fp(item.price)}</span>
                        </label>
                        <DetailsDialog product={item} priceLine={fp(item.price)} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-8 bg-page-2 p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-1 text-[0.875rem] text-muted">{t('À payer aujourd’hui', 'To pay today')}</p>
              <Price cents={today} size="lg" strike={plan ? variant.price + extrasTotal : undefined} />
            </div>
            {monthly > 0 && (
              <div className="text-right">
                <p className="mb-1 text-[0.875rem] text-muted">{t('Puis chaque mois', 'Then every month')}</p>
                <Price cents={monthly} size="sm" monthly />
              </div>
            )}
          </div>
          {plan && (
            <p className="mb-0 mt-2 text-[0.875rem] text-muted">
              {(p => t(
                `Remise de ${fp(variant.price - devicePriceToday)} avec ${p.title}, engagement ${commitmentMonths(product)} mois.`,
                `${fp(variant.price - devicePriceToday)} off with the ${p.title}, ${commitmentMonths(product)}-month commitment.`,
              ))(plan)}
            </p>
          )}
          {tradeInValue > 0 && (
            <p className="mb-0 mt-2 text-[0.875rem]">
              {t(
                `Avec la reprise estimée de votre ${tradeIn?.label} (${fp(tradeInValue)}, versée après contrôle), votre téléphone vous revient à `,
                `With the estimated trade-in of your ${tradeIn?.label} (${fp(tradeInValue)}, paid after inspection), your phone works out at `,
              )}
              <strong>{fp(Math.max(devicePriceToday - tradeInValue, 0))}</strong>.
            </p>
          )}

          {insuranceError && (
            <div className="alert alert-negative mt-4" role="alert">
              <div className="alert-icon"><p className="visually-hidden">{t('Erreur', 'Error')}</p></div>
              <p className="alert-label">{t('Choisissez d’abord votre assurance, ou « Non », plus haut.', 'First choose your insurance, or “No”, above.')}</p>
            </div>
          )}
          {needsInsuranceChoice && !insuranceError && (
            <p className="mb-0 mt-4 text-[0.875rem] font-bold">{t('Indiquez votre choix d’assurance avant d’ajouter au panier.', 'Tell us your insurance choice before adding to your basket.')}</p>
          )}

          <button type="button" className="btn btn-brand mt-4 w-full" disabled={outOfStock} onClick={() => submit()}>
            {outOfStock
              ? t('Indisponible', 'Unavailable')
              : extras.length
                ? t(`Ajouter au panier avec ${extras.length} accessoire${extras.length > 1 ? 's' : ''}`, `Add to basket with ${extras.length} accessor${extras.length > 1 ? 'ies' : 'y'}`)
                : t('Ajouter au panier', 'Add to basket')}
          </button>

          {paymentAvailable('4x', today) && !outOfStock && (
            <section className="mt-5 border-t-1 border-line pt-4" aria-labelledby="pay-later" data-guide="pay-later">
              <h2 id="pay-later" className="mb-3 text-[1rem] font-bold">{t('Ou payez en plusieurs fois sans frais', 'Or pay in interest-free instalments')}</h2>
              <ul className="m-0 grid list-none gap-2 p-0">
                {payOptions
                  .filter(({ choice }) => paymentAvailable(choice.plan, today))
                  .map(({ choice, label }) => {
                    const months = choice.plan === '4x' ? 4 : 12
                    return (
                      <li key={`${choice.plan}-${choice.provider}`} className="flex items-center justify-between gap-3">
                        <span className="text-[0.875rem]">
                          {months} × <strong>{fp(installment(today, months))}</strong> {t('sans frais', 'interest-free')}
                        </span>
                        <button type="button" className="btn btn-default btn-small w-44 flex-none whitespace-nowrap" onClick={() => payWith(choice)}>
                          {t(`${months} fois avec`, `${months}x with`)} {label}
                        </button>
                      </li>
                    )
                  })}
                {canPayInInstallments(today) && (
                  <li className="text-[0.875rem]">
                    {INSTALLMENT_MONTHS} × <strong>{fp(installment(today))}</strong> {t('avec Orange Abrodia, à choisir au panier', 'with Orange Abrodia, choose it in the basket')}
                  </li>
                )}
              </ul>
              <p className="mb-0 mt-2 text-[0.75rem] text-muted">{t('Paiements simulés sur ce site de démonstration. Sous réserve d’acceptation.', 'Payments are simulated on this demo site. Subject to approval.')}</p>
            </section>
          )}

          <p className={`mb-0 mt-3 text-[0.875rem] font-bold ${lowStock ? 'text-negative' : 'text-muted'}`}>
            {outOfStock
              ? t('Ce coloris revient bientôt.', 'This colour is coming back soon.')
              : lowStock
                ? t(`Plus que ${variant.stock} en stock, expédié sous 24 h`, `Only ${variant.stock} left, ships within 24 h`)
                : t('En stock, expédié sous 24 h', 'In stock, ships within 24 h')}
          </p>
        </div>
      </div>
    </div>
  )
}
