'use client'

import { useEffect, useMemo, useState } from 'react'
import { useCart } from '@/lib/cart'
import { groupedAccessories, packContents, packFor, packListPrice } from '@/lib/crosssell'
import { formatPrice } from '@/lib/format'
import { insuranceName, planName } from '@/lib/names'
import {
  canPayInInstallments,
  commitmentMonths,
  devicePrice,
  installment,
  INSTALLMENT_MONTHS,
  insurancePrice,
  isEligiblePlan,
  SCREEN_REPAIR_COST,
} from '@/lib/pricing'
import { track } from '@/lib/track'
import type { Product } from '@/lib/types'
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
 * - assurance au choix du téléphone, argumentée par ce qu'elle évite
 *   (une réparation d'écran à 400 €), avec un choix actif : rien n'est
 *   pré-coché et le client doit répondre ;
 * - accessoires qui vont avec, en trois groupes courts et un pack ;
 * - tout ce qui se paie aujourd'hui peut l'être en 24 fois sans frais.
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
  const { addBundle, tradeIn } = useCart()
  const isPhone = product.kind === 'phone'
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

  const variant = useMemo(
    () =>
      product.variants.find((v) => (!storage || v.storage === storage) && (!color || v.color === color)) ??
      product.variants.find((v) => v.color === color) ??
      product.variants[0],
    [product.variants, storage, color],
  )
  const plan = withPlan ? eligiblePlans.find((p) => p.handle === planHandle) : undefined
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

  const submit = () => {
    if (isPhone && insurances.length && insuranceHandle === null) {
      setInsuranceError(true)
      document.getElementById('assurance')?.focus()
      return
    }
    for (const extra of extraProducts) track({ event: 'cross_sell_add', placement: 'fiche', offer: extra.bundle ? 'pack' : 'accessoire', product: extra.handle, value: extra.price })
    track({ event: 'add_to_cart', product: product.handle, value: today })
    addBundle({
      handle: product.handle,
      sku: variant.sku,
      planHandle: plan?.handle,
      insuranceHandle: insurance?.handle,
      insuranceDeclined: insuranceHandle === '',
      accessories: extraProducts.map((p) => ({ handle: p.handle, sku: p.variants[0].sku })),
    })
    setExtras([])
  }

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
            <legend className="filter-title">Stockage</legend>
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
              Coloris : <span className="font-normal">{color}</span>
            </legend>
            <div className="flex flex-wrap gap-4">
              {colors.map(([name, hex]) => {
                const available = isAvailable(storage, name)
                return (
                  <label key={name} className={`cursor-pointer ${available ? '' : 'opacity-30'}`} title={name}>
                    <input type="radio" name="color" className="visually-hidden" checked={color === name} disabled={!available} onChange={() => setColor(name)} />
                    <span className="swatch" style={{ background: hex }} />
                    <span className="visually-hidden">{name}{available ? '' : ', indisponible'}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {eligiblePlans.length > 0 && (
          <fieldset className="mt-8">
            <legend className="filter-title">Comment souhaitez-vous l’acheter ?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="mode" checked={withPlan} onChange={() => setWithPlan(true)} />
                <span>
                  <span className="block font-bold">Avec un forfait</span>
                  <span className="text-[0.875rem] text-muted">Dès {formatPrice(Math.min(...eligiblePlans.map((p) => devicePrice(product, variant, p))))}</span>
                </span>
              </label>
              <label className="choice">
                <input type="radio" name="mode" checked={!withPlan} onChange={() => setWithPlan(false)} />
                <span>
                  <span className="block font-bold">Seul, sans forfait</span>
                  <span className="text-[0.875rem] text-muted">{formatPrice(variant.price)}</span>
                </span>
              </label>
            </div>
          </fieldset>
        )}

        {withPlan && eligiblePlans.length > 0 && (
          <fieldset className="mt-6">
            <legend className="filter-title">Votre forfait</legend>
            <div className="grid gap-2">
              {eligiblePlans.map((p) => (
                <label key={p.handle} className="choice items-center">
                  <input type="radio" name="plan" checked={planHandle === p.handle} onChange={() => setPlanHandle(p.handle)} />
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-bold">
                      {p.title}
                      {p.popular && <span className="tag tag-small tag-accent">Le plus choisi</span>}
                    </span>
                    <span className="text-[0.875rem] text-muted">
                      {p.data} {p.network !== 'Partagée' ? p.network : ''}, {formatPrice(p.price)}/mois
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-[1.25rem] font-bold">{formatPrice(devicePrice(product, variant, p))}</span>
                    <span className="text-[0.875rem] font-bold text-positive">−{formatPrice(p.subsidy ?? 0)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {isPhone && <TradeInEstimator phonePrice={devicePriceToday} />}

        {isPhone && insurances.length > 0 && (
          <fieldset className="mt-8" aria-describedby="assurance-arg">
            <legend id="assurance" tabIndex={-1} className="filter-title">Voulez-vous assurer votre {product.title} ?</legend>
            <div id="assurance-arg" className="mb-3 grid grid-cols-[auto_1fr] items-center gap-4 bg-warm p-4">
              <p className="mb-0 text-[2rem] font-bold leading-none">{formatPrice(SCREEN_REPAIR_COST)}</p>
              <p className="mb-0 text-[0.875rem]">
                C’est le coût moyen d’une réparation d’écran. L’assurance la couvre dès {formatPrice(cheapestInsurance)}/mois, prix fixé pour ce téléphone.
              </p>
            </div>
            <div className="grid gap-2">
              {insurances.map((i) => (
                <label key={i.handle} className="choice items-center">
                  <input type="radio" name="insurance" checked={insuranceHandle === i.handle} onChange={() => chooseInsurance(i.handle)} />
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-bold">
                      {insuranceName(i)}
                      {i.recommended && <span className="tag tag-small tag-accent">Recommandée</span>}
                    </span>
                    <span className="text-[0.875rem] text-muted">{i.highlights?.join(', ')}</span>
                  </span>
                  <span className="font-bold">{formatPrice(insurancePrice(i, variant))}/mois</span>
                </label>
              ))}
              <label className="choice items-center">
                <input type="radio" name="insurance" checked={insuranceHandle === ''} onChange={() => chooseInsurance('')} />
                <span className="flex-1 font-bold">Non, je ne l’assure pas</span>
              </label>
            </div>
            {insuranceHandle === '' && (
              <div className="alert alert-warning mt-3">
                <div className="alert-icon"><p className="visually-hidden">Attention, </p></div>
                <p className="alert-label">Sans assurance, une casse d’écran reste à votre charge, soit {formatPrice(SCREEN_REPAIR_COST)} en moyenne. Vous pourrez l’ajouter dans les 30 jours.</p>
              </div>
            )}
            {insuranceError && (
              <p className="error-text mt-2" role="alert">Indiquez si vous souhaitez assurer ce téléphone.</p>
            )}
            <p className="mb-0 mt-2 text-[0.875rem] text-muted">Facultative, résiliable chaque mois après 12 mois.</p>
          </fieldset>
        )}

        {(pack || groups.length > 0) && (
          <fieldset className="mt-8">
            <legend className="filter-title">À ajouter avec votre {product.kind === 'phone' ? 'téléphone' : 'appareil'}</legend>
            <p className="mb-3 text-[0.875rem] text-muted">Uniquement des accessoires compatibles. Ils peuvent être payés en 24 fois avec le téléphone.</p>
            {pack && (
              <label className="choice mb-3 items-center">
                <input type="checkbox" checked={extras.includes(pack.handle)} onChange={() => toggleExtra(pack.handle)} />
                <ProductVisual product={pack} className="h-12 w-12 flex-none" />
                <span className="flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-bold">
                    {pack.title}
                    <span className="tag tag-small tag-accent">Prix de pack</span>
                  </span>
                  <span className="text-[0.875rem] text-muted">{pack.tagline}</span>
                </span>
                <span className="text-right">
                  <span className="block font-bold">{formatPrice(pack.price)}</span>
                  <span className="text-[0.875rem] text-muted line-through">{formatPrice(packListPrice(products, pack))}</span>
                </span>
              </label>
            )}
            <div className="grid gap-4">
              {groups.map((group) => (
                <div key={group.id}>
                  <p className="mb-1 text-[0.875rem] font-bold">{group.label}</p>
                  <div className="grid gap-2">
                    {group.items.map((item) => (
                      <label key={item.handle} className="choice items-center">
                        <input type="checkbox" checked={extras.includes(item.handle)} onChange={() => toggleExtra(item.handle)} />
                        <ProductVisual product={item} className="h-10 w-10 flex-none" />
                        <span className="flex-1 text-[0.875rem] font-bold">{item.title}</span>
                        <span className="font-bold">{formatPrice(item.price)}</span>
                      </label>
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
              <p className="mb-1 text-[0.875rem] text-muted">À payer aujourd’hui</p>
              <Price cents={today} size="lg" strike={plan ? variant.price + extrasTotal : undefined} />
            </div>
            {monthly > 0 && (
              <div className="text-right">
                <p className="mb-1 text-[0.875rem] text-muted">Puis chaque mois</p>
                <Price cents={monthly} size="sm" monthly />
              </div>
            )}
          </div>
          {canPayInInstallments(today) && (
            <p className="mb-0 mt-3 font-bold">
              ou {formatPrice(installment(today))}/mois pendant {INSTALLMENT_MONTHS} mois, sans frais
              {extrasTotal > 0 ? ', accessoires compris' : ''}
            </p>
          )}
          {plan && (
            <p className="mb-0 mt-2 text-[0.875rem] text-muted">
              Remise de {formatPrice(variant.price - devicePriceToday)} avec {planName(plan)}, engagement {commitmentMonths(product)} mois sur le forfait.
            </p>
          )}
          {tradeInValue > 0 && (
            <p className="mb-0 mt-2 text-[0.875rem]">
              Avec la reprise estimée de votre {tradeIn?.label} ({formatPrice(tradeInValue)}, versée après contrôle), votre téléphone vous revient à{' '}
              <strong>{formatPrice(Math.max(devicePriceToday - tradeInValue, 0))}</strong>.
            </p>
          )}
          <button type="button" className="btn btn-brand mt-5 w-full" disabled={outOfStock} onClick={submit}>
            {outOfStock ? 'Indisponible' : extras.length ? `Ajouter au panier avec ${extras.length} accessoire${extras.length > 1 ? 's' : ''}` : 'Ajouter au panier'}
          </button>
          <p className={`mb-0 mt-3 text-[0.875rem] font-bold ${lowStock ? 'text-negative' : 'text-muted'}`}>
            {outOfStock ? 'Ce coloris revient bientôt.' : lowStock ? `Plus que ${variant.stock} en stock, expédié sous 24 h` : 'En stock, expédié sous 24 h'}
          </p>
        </div>
      </div>
    </div>
  )
}
