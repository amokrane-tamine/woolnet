import Link from 'next/link'
import { formatPrice, productUrl } from '@/lib/format'
import type { Product } from '@/lib/types'
import { ProductVisual } from './ProductVisual'
import { Stars } from './Stars'

/** Carte produit des listes. bestWithPlan : meilleur prix avec forfait, si applicable */
export function ProductCard({ product, bestWithPlan, href }: { product: Product; bestWithPlan?: number; href?: string }) {
  const colors = Array.from(new Map(product.variants.filter((v) => v.colorHex).map((v) => [v.color, v.colorHex])).entries())
  const lowStock = product.variants.every((v) => (v.stock ?? 99) < 10)
  return (
    <article className="group relative flex flex-col rounded-3xl bg-white p-5 transition-shadow hover:shadow-[0_10px_30px_-12px_rgb(23_21_61/0.25)]">
      <div className="relative grid h-52 place-items-center rounded-2xl bg-laine">
        <ProductVisual product={product} className="h-44 w-44" />
        {product.refurbished && (
          <span className="absolute left-3 top-3 rounded-full bg-sauge-50 px-3 py-1 text-sm font-bold text-sauge">Reconditionné</span>
        )}
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        {product.brand && <p className="text-sm text-encre-soft">{product.brand}</p>}
        <h3 className="text-xl">
          <Link href={href ?? productUrl(product)} className="after:absolute after:inset-0">
            {product.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-encre-soft">{product.tagline}</p>
        {colors.length > 1 && (
          <ul className="mt-3 flex gap-1.5" aria-label="Coloris disponibles">
            {colors.map(([name, hex]) => (
              <li key={name} title={name} className="h-4 w-4 rounded-full ring-1 ring-encre/20" style={{ background: hex }}>
                <span className="sr-only">{name}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-4">
          {bestWithPlan !== undefined && bestWithPlan < product.price ? (
            <>
              <p className="text-sm text-encre-soft">
                Dès <strong className="font-display text-2xl text-encre">{formatPrice(bestWithPlan)}</strong> avec forfait
              </p>
              <p className="text-sm text-encre-soft">ou {formatPrice(product.price)} sans forfait</p>
            </>
          ) : (
            <p className="font-display text-2xl font-extrabold">{formatPrice(product.price)}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <Stars rating={product.rating} reviews={product.reviews} />
            {lowStock && <span className="text-sm font-bold text-alerte">Stock limité</span>}
          </div>
        </div>
      </div>
    </article>
  )
}
