'use client'

import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import type { Product } from '@/lib/types'
import { Price } from './Price'

export function AccessoryBuyBox({ product }: { product: Product }) {
  const { addItem } = useCart()
  const { t } = useT()
  const [sku, setSku] = useState(product.variants[0].sku)
  const variant = product.variants.find((v) => v.sku === sku) ?? product.variants[0]
  const withColors = product.variants.length > 1 && product.variants.some((v) => v.colorHex)

  return (
    <div className="mt-6 bg-page-2 p-6">
      {withColors && (
        <fieldset className="mb-5">
          <legend className="filter-title">{t('Coloris : ', 'Colour: ')}<span className="font-normal">{variant.color}</span></legend>
          <div className="flex gap-4">
            {product.variants.map((v) => (
              <label key={v.sku} className="cursor-pointer" title={v.color}>
                <input type="radio" name="variant" className="visually-hidden" checked={sku === v.sku} onChange={() => setSku(v.sku)} />
                <span className="swatch" style={{ background: v.colorHex }} />
                <span className="visually-hidden">{v.color}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <Price cents={variant.price} size="lg" />
      <button type="button" className="btn btn-brand mt-5 w-full" onClick={() => addItem(product.handle, variant.sku)}>
        {t('Ajouter au panier', 'Add to basket')}
      </button>
      <p className="mb-0 mt-3 text-[0.875rem] text-muted">{t('Livraison standard offerte, retour gratuit sous 14 jours.', 'Free standard delivery, free returns within 14 days.')}</p>
    </div>
  )
}
