'use client'

import Link from 'next/link'
import { useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'
import type { Product } from '@/lib/types'
import { Price } from './Price'

export function PlanCard({ plan, headingLevel = 'h3' }: { plan: Product; headingLevel?: 'h2' | 'h3' }) {
  const { addPlan } = useCart()
  const Heading = headingLevel
  const popular = Boolean(plan.popular)
  return (
    <article className="tag-card flex flex-col" data-popular={popular}>
      {popular && (
        <p className="absolute -top-3 left-6 rounded-full bg-pelote px-3 py-1 text-sm font-bold text-encre">Le plus choisi</p>
      )}
      <Heading className="text-2xl">{plan.title.replace('Woolnet ', '')}</Heading>
      <p className={`mt-1 text-sm ${popular ? 'text-white/75' : 'text-encre-soft'}`}>{plan.tagline}</p>
      <p className="mt-5 font-display text-5xl font-extrabold leading-none" style={{ fontVariationSettings: "'wdth' 75" }}>
        {plan.data}
        <span className={`ml-2 align-middle text-base font-bold ${popular ? 'text-pelote' : 'text-myrtille'}`}>{plan.network}</span>
      </p>
      <Price cents={plan.price} monthly size="sm" className="mt-4" />
      <ul className={`mt-5 grid gap-2 text-sm ${popular ? 'text-white/85' : ''}`}>
        {plan.highlights?.map((item) => (
          <li key={item} className="flex gap-2">
            <svg viewBox="0 0 20 20" className={`mt-0.5 h-4 w-4 flex-none ${popular ? 'text-pelote' : 'text-sauge'}`} aria-hidden="true">
              <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-auto grid gap-2 pt-6">
        <button
          type="button"
          onClick={() => addPlan(plan.handle)}
          className={`btn ${popular ? 'bg-pelote text-encre hover:bg-white' : 'btn-primary'}`}
        >
          Choisir {plan.title.replace('Woolnet ', '')}
        </button>
        {plan.planFor === 'phone' && (plan.subsidy ?? 0) > 0 && (
          <Link
            href={`/telephones?forfait=${plan.handle}`}
            className={`btn ${popular ? 'text-white hover:bg-white/10' : 'hover:bg-laine'}`}
          >
            Avec un téléphone, jusqu’à {formatPrice(plan.subsidy!)} de remise
          </Link>
        )}
      </div>
    </article>
  )
}
