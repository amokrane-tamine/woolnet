'use client'

import { useMemo, useState } from 'react'
import { useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'
import { commitmentMonths, devicePrice, insurancePrice, isEligiblePlan } from '@/lib/pricing'
import type { Product } from '@/lib/types'
import { Price } from './Price'
import { ProductVisual } from './ProductVisual'
import { Stars } from './Stars'

/**
 * Configurateur d'un téléphone ou d'un objet connecté :
 * variante, avec ou sans forfait, assurance (téléphones uniquement).
 *
 * Principes CRO appliqués :
 * - le prix avec forfait et le prix sans forfait sont visibles en même temps ;
 * - le récapitulatif sépare « aujourd'hui » et « chaque mois » ;
 * - l'assurance est proposée mais jamais pré-cochée (consentement explicite).
 */
export function DeviceConfigurator({
  product,
  plans,
  insurances,
  initialPlan,
}: {
  product: Product
  plans: Product[]
  insurances: Product[]
  initialPlan?: string
}) {
  const { addBundle, addItem } = useCart()
  const eligiblePlans = plans.filter((plan) => isEligiblePlan(product, plan))
  const defaultPlan =
    eligiblePlans.find((plan) => plan.handle === initialPlan) ?? eligiblePlans.find((plan) => plan.popular) ?? eligiblePlans[0]

  const storages = Array.from(new Set(product.variants.map((v) => v.storage).filter(Boolean))) as string[]
  const colors = Array.from(new Map(product.variants.filter((v) => v.color).map((v) => [v.color!, v.colorHex])).entries())

  const [storage, setStorage] = useState(product.variants[0].storage)
  const [color, setColor] = useState(product.variants[0].color)
  const [withPlan, setWithPlan] = useState(Boolean(defaultPlan))
  const [planHandle, setPlanHandle] = useState(defaultPlan?.handle)
  const [insuranceHandle, setInsuranceHandle] = useState<string>('')

  const variant = useMemo(
    () =>
      product.variants.find((v) => (!storage || v.storage === storage) && (!color || v.color === color)) ??
      product.variants.find((v) => v.color === color) ??
      product.variants[0],
    [product.variants, storage, color],
  )
  const plan = withPlan ? eligiblePlans.find((p) => p.handle === planHandle) : undefined
  const insurance = insurances.find((i) => i.handle === insuranceHandle)
  const today = devicePrice(product, variant, plan)
  const monthly = (plan?.price ?? 0) + (insurance ? insurancePrice(insurance, variant) : 0)
  const outOfStock = variant.stock === 0
  const lowStock = (variant.stock ?? 99) < 8

  const isAvailable = (s?: string, c?: string) =>
    product.variants.some((v) => (!s || v.storage === s) && (!c || v.color === c))

  const submit = () => {
    if (plan || insurance) {
      addBundle({ handle: product.handle, sku: variant.sku, planHandle: plan?.handle, insuranceHandle: insurance?.handle })
    } else {
      addItem(product.handle, variant.sku)
    }
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_28rem]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="grid aspect-square place-items-center rounded-[2rem] bg-white">
          <ProductVisual product={product} color={variant.colorHex} className="h-3/4 w-3/4" />
        </div>
      </div>

      <div>
        {product.brand && <p className="font-bold text-encre-soft">{product.brand}</p>}
        <h1 className="text-4xl font-extrabold md:text-5xl">{product.title}</h1>
        <p className="mt-2 text-lg text-encre-soft">{product.tagline}</p>
        <div className="mt-3"><Stars rating={product.rating} reviews={product.reviews} /></div>

        {storages.length > 1 && (
          <fieldset className="mt-8">
            <legend className="font-bold">Stockage</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {storages.map((s) => (
                <label key={s} className="choice min-w-28 justify-center py-3">
                  <input type="radio" name="storage" className="sr-only" checked={storage === s} onChange={() => setStorage(s)} />
                  <span className="font-bold">{s}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {colors.length > 0 && (
          <fieldset className="mt-6">
            <legend className="font-bold">
              Coloris : <span className="font-normal">{color}</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {colors.map(([name, hex]) => {
                const available = isAvailable(storage, name)
                return (
                  <label key={name} className={`relative cursor-pointer ${available ? '' : 'opacity-35'}`} title={name}>
                    <input
                      type="radio"
                      name="color"
                      className="peer sr-only"
                      checked={color === name}
                      disabled={!available}
                      onChange={() => setColor(name)}
                    />
                    <span
                      className="block h-10 w-10 rounded-full ring-1 ring-encre/20 peer-checked:ring-4 peer-checked:ring-myrtille peer-focus-visible:outline-3 peer-focus-visible:outline-pelote"
                      style={{ background: hex }}
                    />
                    <span className="sr-only">{name}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {eligiblePlans.length > 0 && (
          <fieldset className="mt-8">
            <legend className="font-bold">Comment souhaitez-vous l’acheter ?</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="mode" checked={withPlan} onChange={() => setWithPlan(true)} />
                <span>
                  <span className="block font-bold">Avec un forfait</span>
                  <span className="text-sm text-encre-soft">
                    Dès {formatPrice(Math.min(...eligiblePlans.map((p) => devicePrice(product, variant, p))))}
                  </span>
                </span>
              </label>
              <label className="choice">
                <input type="radio" name="mode" checked={!withPlan} onChange={() => setWithPlan(false)} />
                <span>
                  <span className="block font-bold">Seul, sans forfait</span>
                  <span className="text-sm text-encre-soft">{formatPrice(variant.price)}</span>
                </span>
              </label>
            </div>
          </fieldset>
        )}

        {withPlan && eligiblePlans.length > 0 && (
          <fieldset className="mt-6">
            <legend className="font-bold">Votre forfait</legend>
            <div className="mt-2 grid gap-2">
              {eligiblePlans.map((p) => (
                <label key={p.handle} className="choice items-center">
                  <input type="radio" name="plan" checked={planHandle === p.handle} onChange={() => setPlanHandle(p.handle)} />
                  <span className="flex-1">
                    <span className="flex items-center gap-2 font-bold">
                      {p.title}
                      {p.popular && <span className="rounded-full bg-pelote-50 px-2 py-0.5 text-xs text-encre">Le plus choisi</span>}
                    </span>
                    <span className="text-sm text-encre-soft">
                      {p.data} {p.network !== 'Partagée' ? p.network : ''}, {formatPrice(p.price)}/mois
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-xl font-bold">{formatPrice(devicePrice(product, variant, p))}</span>
                    <span className="text-xs text-sauge font-bold">−{formatPrice(p.subsidy ?? 0)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {product.kind === 'phone' && insurances.length > 0 && (
          <fieldset className="mt-6">
            <legend className="font-bold">Assurance Woolnet Protect</legend>
            <p className="text-sm text-encre-soft">Facultative. Résiliable chaque mois après 12 mois.</p>
            <div className="mt-2 grid gap-2">
              <label className="choice items-center">
                <input type="radio" name="insurance" checked={insuranceHandle === ''} onChange={() => setInsuranceHandle('')} />
                <span className="flex-1 font-bold">Sans assurance</span>
              </label>
              {insurances.map((i) => (
                <label key={i.handle} className="choice items-center">
                  <input type="radio" name="insurance" checked={insuranceHandle === i.handle} onChange={() => setInsuranceHandle(i.handle)} />
                  <span className="flex-1">
                    <span className="flex items-center gap-2 font-bold">
                      {i.title.replace('Woolnet Protect ', '')}
                      {i.recommended && <span className="rounded-full bg-citron-50 px-2 py-0.5 text-xs">Recommandée</span>}
                    </span>
                    <span className="text-sm text-encre-soft">{i.highlights?.join(', ')}</span>
                  </span>
                  <span className="font-bold">{formatPrice(insurancePrice(i, variant))}/mois</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-8 rounded-3xl bg-encre p-6 text-white">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-white/70">À payer aujourd’hui</p>
              <Price cents={today} size="lg" strike={plan ? variant.price : undefined} />
            </div>
            {monthly > 0 && (
              <div className="text-right">
                <p className="text-sm text-white/70">Puis chaque mois</p>
                <Price cents={monthly} size="sm" monthly />
              </div>
            )}
          </div>
          {plan && (
            <p className="mt-3 text-sm text-white/75">
              Remise de {formatPrice(variant.price - today)} avec {plan.title}, engagement {commitmentMonths(product)} mois sur le forfait.
            </p>
          )}
          <button type="button" className="btn mt-5 w-full bg-pelote text-encre hover:bg-white" disabled={outOfStock} onClick={submit}>
            {outOfStock ? 'Indisponible' : 'Ajouter au panier'}
          </button>
          <p className={`mt-3 text-sm font-bold ${lowStock ? 'text-citron' : 'text-white/75'}`}>
            {outOfStock
              ? 'Ce coloris revient bientôt.'
              : lowStock
                ? `Plus que ${variant.stock} en stock, expédié sous 24 h`
                : 'En stock, expédié sous 24 h'}
          </p>
        </div>
      </div>
    </div>
  )
}
