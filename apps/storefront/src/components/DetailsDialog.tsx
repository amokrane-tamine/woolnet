'use client'

import { useRef } from 'react'
import { useT } from '@/lib/locale-client'
import type { Product } from '@/lib/types'
import { ProductVisual } from './ProductVisual'

/**
 * « Voir plus » : ouvre une fenêtre de détail sur un forfait, un téléphone,
 * un accessoire ou une assurance, sans quitter la page en cours.
 * Fenêtre native <dialog> : focus piégé, fermeture par Échap.
 */
export function DetailsDialog({
  product,
  priceLine,
  label,
  className = 'link link-small',
}: {
  product: Product
  /** Ligne de prix à afficher (déjà formatée dans le contexte de la page) */
  priceLine?: string
  label?: string
  className?: string
}) {
  const { t } = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const id = `detail-${product.handle}`
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          ref.current?.showModal()
        }}
      >
        {label ?? t('Voir plus', 'See more')}
        <span className="visually-hidden"> : {product.title}</span>
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${id}-title`}
        className="m-auto w-[min(40rem,calc(100%-2rem))] max-h-[85vh] overflow-y-auto border-0 bg-page p-0 text-ink shadow-[0_8px_8px_-2px_rgba(0,0,0,0.16)] backdrop:bg-[var(--bs-color-overlay-backdrop)]"
        onClick={(event) => {
          if (event.target === ref.current) ref.current?.close()
        }}
        // Échap ferme la fenêtre seule, pas le tiroir qui la contient
        onKeyDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-4 border-b-1 border-line-muted p-6">
          <div className="grid h-20 w-20 flex-none place-items-center bg-page-2">
            <ProductVisual product={product} className="h-16 w-16" />
          </div>
          <div className="flex-1">
            {product.brand && <p className="mb-0 text-[0.875rem] text-muted">{product.brand}</p>}
            <h2 id={`${id}-title`} className="h3 mb-1">{product.title}</h2>
            <p className="mb-0 text-muted">{product.tagline}</p>
          </div>
          <button type="button" className="btn btn-minimal btn-icon btn-small" onClick={() => ref.current?.close()} aria-label={t('Fermer', 'Close')}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>
        <div className="grid gap-5 p-6">
          {priceLine && <p className="mb-0 text-[1.25rem] font-bold">{priceLine}</p>}
          <p className="mb-0">{product.description}</p>
          {product.highlights?.length ? (
            <ul className="m-0 grid list-none gap-2 p-0">
              {product.highlights.map((item) => (
                <li key={item} className="flex gap-2">
                  <svg viewBox="0 0 20 20" width="16" height="16" className="mt-1 flex-none text-positive" aria-hidden="true">
                    <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
          {product.specs.length > 0 && (
            <dl className="m-0 grid gap-x-8 sm:grid-cols-2">
              {product.specs.map((spec) => (
                <div key={spec.label} className="flex justify-between gap-4 border-b-1 border-line-muted py-2 text-[0.875rem]">
                  <dt className="text-muted">{spec.label}</dt>
                  <dd className="m-0 text-right font-bold">{spec.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div>
            <button type="button" className="btn btn-default" onClick={() => ref.current?.close()}>
              {t('Fermer', 'Close')}
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}
