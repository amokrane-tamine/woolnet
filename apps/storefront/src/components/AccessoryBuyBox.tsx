'use client'

import { useState } from 'react'
import { useCart } from '@/lib/cart'
import type { Product } from '@/lib/types'
import { Price } from './Price'

export function AccessoryBuyBox({ product }: { product: Product }) {
  const { addItem } = useCart()
  const [sku, setSku] = useState(product.variants[0].sku)
  const variant = product.variants.find((v) => v.sku === sku) ?? product.variants[0]
  const withColors = product.variants.length > 1 && product.variants.some((v) => v.colorHex)

  return (
    <div className="mt-6 rounded-3xl bg-white p-6">
      {withColors && (
        <fieldset className="mb-5">
          <legend className="font-bold">Coloris : <span className="font-normal">{variant.color}</span></legend>
          <div className="mt-2 flex gap-3">
            {product.variants.map((v) => (
              <label key={v.sku} className="cursor-pointer" title={v.color}>
                <input type="radio" name="variant" className="peer sr-only" checked={sku === v.sku} onChange={() => setSku(v.sku)} />
                <span className="block h-10 w-10 rounded-full ring-1 ring-encre/20 peer-checked:ring-4 peer-checked:ring-myrtille peer-focus-visible:outline-3 peer-focus-visible:outline-pelote" style={{ background: v.colorHex }} />
                <span className="sr-only">{v.color}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Price cents={variant.price} size="lg" />
      <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => addItem(product.handle, variant.sku)}>
        Ajouter au panier
      </button>
      <p className="mt-3 text-sm text-encre-soft">Livraison standard offerte, retour gratuit sous 14 jours.</p>
    </div>
  )
}
