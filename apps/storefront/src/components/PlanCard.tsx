'use client'

import Link from 'next/link'
import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import { planName } from '@/lib/names'
import type { Product } from '@/lib/types'
import { Price } from './Price'

/**
 * Carte forfait. Le téléphone est proposé sur la carte même (bonne pratique
 * Pologne, Belgique) : remise maximale et lien vers les téléphones déjà
 * remisés pour ce forfait. Le nom mène à la page détaillée du forfait.
 */
export function PlanCard({ plan, headingLevel = 'h3' }: { plan: Product; headingLevel?: 'h2' | 'h3' }) {
  const { addPlan, lines, ready } = useCart()
  const inBasket = ready && lines.some((line) => line.handle === plan.handle)
  const { t, fp } = useT()
  const Heading = headingLevel
  const popular = Boolean(plan.popular)
  return (
    <article className={`card-o relative flex w-full flex-col p-6 ${popular ? 'border-line-strong shadow-[inset_0_0_0_1px_var(--bs-color-border-emphasized)]' : ''}`}>
      {popular && <p className="tag tag-accent absolute -top-4 left-6 m-0">{t('Le plus choisi', 'Most popular')}</p>}
      <Heading className="h3 mb-1">
        <Link href={`/forfaits/${plan.handle}`} className="text-ink no-underline hover:underline">{planName(plan)}</Link>
      </Heading>
      <p className="mb-0 text-[0.875rem] text-muted">{plan.tagline}</p>
      <p className="mb-0 mt-5 text-[2.5rem] font-bold leading-none tracking-[-0.02em]">
        {plan.data}
        <span className="ml-2 align-middle text-[1rem]">{plan.network}</span>
      </p>
      <Price cents={plan.price} monthly size="sm" className="mt-4" />
      <ul className="m-0 mt-5 grid list-none gap-2 p-0 text-[0.875rem]">
        {plan.highlights?.map((item) => (
          <li key={item} className="flex gap-2">
            <svg viewBox="0 0 20 20" width="16" height="16" className="mt-0.5 flex-none text-positive" aria-hidden="true">
              <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
            </svg>
            {item}
          </li>
        ))}
      </ul>
      <div className="mt-auto grid gap-2 pt-6">
        {inBasket ? (
          <>
            <p className="m-0 flex items-center justify-center gap-2 font-bold text-positive" role="status">
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
              </svg>
              {t(`${planName(plan)} est dans votre panier`, `${planName(plan)} is in your basket`)}
            </p>
            <Link href="/panier" className="btn btn-default">{t('Voir le panier', 'View basket')}</Link>
          </>
        ) : (
          <button type="button" onClick={() => addPlan(plan.handle)} className={`btn ${popular ? 'btn-brand' : 'btn-strong'}`}>
            {t('Choisir', 'Choose')} {planName(plan)}
          </button>
        )}
        {plan.planFor === 'phone' && (plan.subsidy ?? 0) > 0 ? (
          <Link href={`/telephones?forfait=${plan.handle}`} className="link link-chevron self-center" data-guide={popular ? 'plan-phone-offer' : undefined}>
            {t(`Avec un téléphone : jusqu’à ${fp(plan.subsidy!)} de remise`, `With a phone: up to ${fp(plan.subsidy!)} off`)}
          </Link>
        ) : (
          <Link href={`/forfaits/${plan.handle}`} className="link link-chevron self-center">
            {t('Détails du forfait', 'Plan details')}
          </Link>
        )}
      </div>
    </article>
  )
}
