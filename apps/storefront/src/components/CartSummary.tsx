'use client'

import Link from 'next/link'
import { useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'
import { canPayInInstallments, installment, INSTALLMENT_MONTHS } from '@/lib/pricing'

export function CartSummary({
  cta,
  deliveryPrice = 0,
  children,
}: {
  cta?: { href: string; label: string }
  deliveryPrice?: number
  children?: React.ReactNode
}) {
  const { todayTotal, monthlyTotal, savings, lines, tradeIn } = useCart()
  const hasMonthly = lines.some((l) => l.monthly)
  const hasPhone = lines.some((l) => l.product.kind === 'phone')
  const total = todayTotal + deliveryPrice
  return (
    <aside className="lg:sticky lg:top-36 lg:self-start" aria-label="Récapitulatif">
      <div className="card-o p-6">
        <h2 className="h3">Récapitulatif</h2>
        <dl className="m-0 grid gap-3">
          <div className="flex justify-between">
            <dt>Articles</dt>
            <dd className="m-0 font-bold">{formatPrice(todayTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Livraison</dt>
            <dd className="m-0 font-bold">{deliveryPrice ? formatPrice(deliveryPrice) : 'Offerte'}</dd>
          </div>
          {savings > 0 && (
            <div className="flex justify-between text-positive">
              <dt>Remises forfait</dt>
              <dd className="m-0 font-bold">−{formatPrice(savings)}</dd>
            </div>
          )}
          <div className="mt-2 flex items-baseline justify-between border-t-1 border-line pt-4">
            <dt className="font-bold">À payer aujourd’hui</dt>
            <dd className="price m-0 text-[2rem]">{formatPrice(total)}</dd>
          </div>
          {canPayInInstallments(total) && (
            <div className="flex items-baseline justify-between text-[0.875rem]">
              <dt>ou en {INSTALLMENT_MONTHS} fois sans frais</dt>
              <dd className="m-0 font-bold">{formatPrice(installment(total))}/mois</dd>
            </div>
          )}
          {hasMonthly && (
            <div className="flex items-baseline justify-between">
              <dt>Puis chaque mois</dt>
              <dd className="m-0 text-[1.25rem] font-bold">{formatPrice(monthlyTotal)}</dd>
            </div>
          )}
          {hasPhone && tradeIn && (
            <div className="flex items-baseline justify-between border-t-1 border-line-muted pt-3 text-[0.875rem]">
              <dt>Reprise estimée de votre {tradeIn.label}, versée après contrôle</dt>
              <dd className="m-0 font-bold text-positive">−{formatPrice(tradeIn.value)}</dd>
            </div>
          )}
        </dl>
        {hasMonthly && <p className="mb-0 mt-3 text-[0.875rem] text-muted">Le premier mois est prélevé après l’activation de la ligne.</p>}
        {children}
        {cta && (
          <Link href={cta.href} className="btn btn-brand mt-6 w-full">
            {cta.label}
          </Link>
        )}
      </div>
      <ul className="m-0 mt-4 grid list-none gap-2 px-1 text-[0.875rem] text-muted">
        <li>Paiement sécurisé, 3D Secure</li>
        <li>{INSTALLMENT_MONTHS} fois sans frais dès 100 €, accessoires compris</li>
        <li>14 jours pour changer d’avis</li>
      </ul>
    </aside>
  )
}
