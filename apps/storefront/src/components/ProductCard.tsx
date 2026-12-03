import Link from 'next/link'
import { formatPrice, productUrl } from '@/lib/format'
import { canPayInInstallments, installment, INSTALLMENT_MONTHS } from '@/lib/pricing'
import type { Product } from '@/lib/types'
import { ProductVisual } from './ProductVisual'
import { Stars } from './Stars'

/**
 * Carte produit des listes (carte OUDS : surface blanche, bordure fine, angles droits).
 * bestWithPlan : meilleur prix avec forfait, si applicable.
 * Le prix mensuel en 24 fois sans frais est affiché à côté du prix comptant :
 * c'est l'argument principal face aux revendeurs.
 */
export function ProductCard({
  product,
  bestWithPlan,
  href,
  badge,
}: {
  product: Product
  bestWithPlan?: number
  href?: string
  badge?: string
}) {
  const colors = Array.from(new Map(product.variants.filter((v) => v.colorHex).map((v) => [v.color, v.colorHex])).entries())
  const lowStock = product.variants.every((v) => (v.stock ?? 99) < 10)
  const withPlan = bestWithPlan !== undefined && bestWithPlan < product.price
  const financed = product.kind !== 'accessory' && canPayInInstallments(product.price)
  return (
    <article className="card-o group relative flex flex-col p-5 hover:border-line-strong">
      <div className="relative grid h-52 place-items-center bg-page-2">
        <ProductVisual product={product} className="h-44 w-44" />
        <ul className="absolute left-3 top-3 m-0 flex list-none flex-wrap gap-2 p-0">
          {badge && <li className="tag tag-small tag-accent">{badge}</li>}
          {product.webExclusive && <li className="tag tag-small">{product.webExclusive}</li>}
          {product.refurbished && <li className="tag tag-small tag-positive tag-muted">Reconditionné</li>}
          {product.bundle && <li className="tag tag-small tag-accent">Prix de pack</li>}
        </ul>
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        {product.brand && <p className="mb-0 text-[0.875rem] text-muted">{product.brand}</p>}
        <h3 className="h4 mb-1">
          <Link href={href ?? productUrl(product)} className="text-ink no-underline after:absolute after:inset-0 hover:underline">
            {product.title}
          </Link>
        </h3>
        <p className="mb-0 text-[0.875rem] text-muted">{product.tagline}</p>
        {colors.length > 1 && (
          <ul className="m-0 mt-3 flex list-none gap-1.5 p-0" aria-label="Coloris disponibles">
            {colors.map(([name, hex]) => (
              <li key={name} title={name} className="h-4 w-4 rounded-full shadow-[inset_0_0_0_1px_var(--bs-color-border-default)]" style={{ background: hex }}>
                <span className="visually-hidden">{name}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-4">
          {withPlan ? (
            <>
              <p className="mb-0 text-[0.875rem]">
                Dès <strong className="price text-[1.5rem]">{formatPrice(bestWithPlan)}</strong> avec forfait
              </p>
              <p className="mb-0 text-[0.875rem] text-muted">
                ou {formatPrice(product.price)} sans forfait
                {product.storePrice && product.storePrice > product.price && (
                  <>, <span className="line-through">{formatPrice(product.storePrice)}</span> en boutique</>
                )}
              </p>
            </>
          ) : (
            <p className="mb-0">
              <span className="price text-[1.5rem]">{formatPrice(product.price)}</span>
              {product.storePrice && product.storePrice > product.price && (
                <span className="ml-2 text-[0.875rem] text-muted line-through">
                  <span className="visually-hidden">prix en boutique </span>
                  {formatPrice(product.storePrice)}
                </span>
              )}
            </p>
          )}
          {financed && (
            <p className="mb-0 text-[0.875rem] font-bold">
              ou {formatPrice(installment(product.price))}/mois en {INSTALLMENT_MONTHS} fois sans frais
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <Stars rating={product.rating} reviews={product.reviews} />
            {lowStock && <span className="text-[0.875rem] font-bold text-negative">Stock limité</span>}
          </div>
        </div>
      </div>
    </article>
  )
}
