'use client'

import Link from 'next/link'
import { useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'

export function CartSummary({
  cta,
  deliveryPrice = 0,
  children,
}: {
  cta?: { href: string; label: string }
  deliveryPrice?: number
  children?: React.ReactNode
}) {
  const { todayTotal, monthlyTotal, savings, lines } = useCart()
  const hasMonthly = lines.some((l) => l.monthly)
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Récapitulatif">
      <div className="rounded-3xl bg-encre p-6 text-white">
        <h2 className="font-display text-2xl font-bold">Récapitulatif</h2>
        <dl className="mt-5 grid gap-3">
          <div className="flex justify-between">
            <dt>Articles</dt>
            <dd className="font-bold">{formatPrice(todayTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Livraison</dt>
            <dd className="font-bold">{deliveryPrice ? formatPrice(deliveryPrice) : 'Offerte'}</dd>
          </div>
          {savings > 0 && (
            <div className="flex justify-between text-citron">
              <dt>Remises forfait</dt>
              <dd className="font-bold">−{formatPrice(savings)}</dd>
            </div>
          )}
          <div className="mt-2 flex items-baseline justify-between border-t border-white/20 pt-4">
            <dt className="font-bold">À payer aujourd’hui</dt>
            <dd className="font-display text-3xl font-extrabold">{formatPrice(todayTotal + deliveryPrice)}</dd>
          </div>
          {hasMonthly && (
            <div className="flex items-baseline justify-between">
              <dt>Puis chaque mois</dt>
              <dd className="font-display text-xl font-bold">{formatPrice(monthlyTotal)}</dd>
            </div>
          )}
        </dl>
        {hasMonthly && <p className="mt-2 text-sm text-white/65">Le premier mois est prélevé après l’activation de la ligne.</p>}
        {children}
        {cta && (
          <Link href={cta.href} className="btn mt-6 w-full bg-pelote text-encre hover:bg-white">
            {cta.label}
          </Link>
        )}
      </div>
      <ul className="mt-4 grid gap-2 px-2 text-sm text-encre-soft">
        <li>Paiement sécurisé, 3D Secure</li>
        <li>14 jours pour changer d’avis</li>
        <li>eSIM activée en 10 minutes</li>
      </ul>
    </aside>
  )
}
