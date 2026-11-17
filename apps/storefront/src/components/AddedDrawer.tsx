'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef } from 'react'
import { useCart } from '@/lib/cart'
import { compatibleAccessories, protectionPack } from '@/lib/crosssell'
import { formatPrice, productUrl } from '@/lib/format'
import { devicePrice, insurancePrice } from '@/lib/pricing'
import type { Product } from '@/lib/types'
import { ProductVisual } from './ProductVisual'

/**
 * Tiroir affiché après chaque ajout au panier : c'est le principal point de
 * cross-sell. Les suggestions dépendent de ce qui vient d'être ajouté.
 */
export function AddedDrawer() {
  const { lastAdded, dismissLastAdded, lines, products, addItem, addInsurance, todayTotal, monthlyTotal } = useCart()
  const closeRef = useRef<HTMLButtonElement>(null)

  const line = lines.find((l) => l.id === lastAdded?.lineId)
  const product = line?.product

  useEffect(() => {
    if (!lastAdded) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && dismissLastAdded()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lastAdded, dismissLastAdded])

  const suggestions = useMemo(() => {
    if (!product) return { accessories: [] as Product[], phones: [] as { product: Product; price: number }[] }
    const inCart = lines.map((l) => l.handle)
    if (product.kind === 'phone' || product.kind === 'iot') {
      const pack = product.kind === 'phone' ? (protectionPack(products, product) ?? []).map((p) => p.handle) : []
      return { accessories: compatibleAccessories(products, [product], [...inCart, ...pack]).slice(0, 3), phones: [] }
    }
    if (product.kind === 'plan' && product.planFor === 'phone') {
      const phones = products
        .filter((p) => p.kind === 'phone')
        .map((p) => ({ product: p, price: devicePrice(p, p.variants[0], product) }))
        .sort((a, b) => a.price - b.price)
        .slice(0, 3)
      return { accessories: [], phones }
    }
    if (product.kind === 'accessory') {
      const devices = lines.filter((l) => l.product.kind === 'phone').map((l) => l.product)
      return { accessories: compatibleAccessories(products, devices, inCart).filter((a) => a.handle !== product.handle).slice(0, 3), phones: [] }
    }
    return { accessories: [], phones: [] }
  }, [product, products, lines])

  if (!lastAdded || !line || !product) return null

  const insured = lines.some((l) => l.insuresLineId === line.id)
  const insurances = products.filter((p) => p.kind === 'insurance')
  const pack = product.kind === 'phone' ? protectionPack(products, product) : null
  const packInCart = pack?.every((item) => lines.some((l) => l.handle === item.handle))

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="added-title">
      <button type="button" aria-label="Fermer" className="absolute inset-0 bg-encre/40" onClick={dismissLastAdded} tabIndex={-1} />
      <div className="drawer-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col overflow-y-auto bg-laine shadow-2xl">
        <div className="flex items-start gap-4 bg-white p-6">
          <div className="grid h-20 w-20 flex-none place-items-center rounded-2xl bg-laine">
            <ProductVisual product={product} color={line.variant.colorHex} className="h-16 w-16" />
          </div>
          <div className="flex-1">
            <p id="added-title" className="flex items-center gap-2 font-bold text-sauge">
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
                <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Ajouté au panier
            </p>
            <p className="mt-1 font-display text-xl font-bold">{product.title}</p>
            <p className="text-sm text-encre-soft">
              {line.variant.title !== 'Standard' && `${line.variant.title}, `}
              {line.monthly ? `${formatPrice(line.unitPrice)}/mois` : formatPrice(line.unitPrice)}
              {line.planHandle && line.unitPrice < line.listPrice && ` au lieu de ${formatPrice(line.listPrice)}`}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={dismissLastAdded} className="rounded-full p-2 hover:bg-laine" aria-label="Fermer">
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="grid flex-1 content-start gap-6 p-6">
          {product.kind === 'phone' && !insured && (
            <section aria-labelledby="protect-title">
              <h2 id="protect-title" className="text-xl">Protégez votre {product.title}</h2>
              <div className="mt-3 grid gap-2">
                {insurances.map((insurance) => (
                  <button
                    key={insurance.handle}
                    type="button"
                    onClick={() => addInsurance(line.id, insurance.handle)}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 text-left ring-myrtille hover:ring-2"
                  >
                    <span>
                      <span className="block font-bold">{insurance.title.replace('Woolnet Protect ', '')}</span>
                      <span className="text-sm text-encre-soft">{insurance.tagline}</span>
                    </span>
                    <span className="flex-none text-right">
                      <span className="block font-display text-lg font-bold">{formatPrice(insurancePrice(insurance, line.variant))}</span>
                      <span className="text-sm text-encre-soft">/mois</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {product.kind === 'phone' && insured && (
            <p className="rounded-2xl bg-sauge-50 p-4 font-bold text-sauge">Votre téléphone est assuré avec Woolnet Protect.</p>
          )}

          {pack && !packInCart && (
            <section className="rounded-2xl bg-citron-50 p-4">
              <h2 className="text-lg">Pack protection</h2>
              <p className="text-sm text-encre-soft">{pack.map((p) => p.title).join(' et ')}</p>
              <button
                type="button"
                className="btn btn-primary mt-3 w-full"
                onClick={() => pack.forEach((item) => addItem(item.handle, item.variants[0].sku))}
              >
                Ajouter les deux pour {formatPrice(pack.reduce((sum, p) => sum + p.price, 0))}
              </button>
            </section>
          )}

          {suggestions.accessories.length > 0 && (
            <section aria-labelledby="acc-title">
              <h2 id="acc-title" className="text-xl">
                {product.kind === 'accessory' ? 'Souvent ajoutés ensemble' : 'Compatibles avec votre appareil'}
              </h2>
              <ul className="mt-3 grid gap-2">
                {suggestions.accessories.map((accessory) => (
                  <li key={accessory.handle} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                    <ProductVisual product={accessory} className="h-12 w-12 flex-none" />
                    <Link href={productUrl(accessory)} onClick={dismissLastAdded} className="flex-1 text-sm font-bold hover:underline">
                      {accessory.title}
                      <span className="block font-normal text-encre-soft">{formatPrice(accessory.price)}</span>
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost min-h-10 px-4 text-sm"
                      onClick={() => addItem(accessory.handle, accessory.variants[0].sku)}
                      aria-label={`Ajouter ${accessory.title}`}
                    >
                      Ajouter
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {suggestions.phones.length > 0 && (
            <section aria-labelledby="phones-title">
              <h2 id="phones-title" className="text-xl">Un téléphone avec ce forfait ?</h2>
              <ul className="mt-3 grid gap-2">
                {suggestions.phones.map(({ product: phone, price }) => (
                  <li key={phone.handle}>
                    <Link
                      href={`${productUrl(phone)}?forfait=${product.handle}`}
                      onClick={dismissLastAdded}
                      className="flex items-center gap-3 rounded-2xl bg-white p-3 hover:ring-2 hover:ring-myrtille"
                    >
                      <ProductVisual product={phone} className="h-12 w-12 flex-none" />
                      <span className="flex-1 font-bold">{phone.title}</span>
                      <span className="text-right">
                        <span className="block font-display text-lg font-bold">{formatPrice(price)}</span>
                        <span className="text-sm text-encre-soft line-through">{formatPrice(phone.price)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="sticky bottom-0 grid gap-3 border-t border-laine-deep bg-white p-6">
          <div className="flex justify-between text-sm">
            <span>Aujourd’hui</span>
            <strong>{formatPrice(todayTotal)}</strong>
          </div>
          {monthlyTotal > 0 && (
            <div className="flex justify-between text-sm">
              <span>Chaque mois</span>
              <strong>{formatPrice(monthlyTotal)}</strong>
            </div>
          )}
          <Link href="/panier" onClick={dismissLastAdded} className="btn btn-primary">
            Voir le panier
          </Link>
          <button type="button" onClick={dismissLastAdded} className="btn hover:bg-laine">
            Continuer mes achats
          </button>
        </div>
      </div>
    </div>
  )
}
