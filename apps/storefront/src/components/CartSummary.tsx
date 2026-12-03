'use client'

import Link from 'next/link'
import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import { INSTALLMENT_MONTHS, PROVIDER_NAME } from '@/lib/pricing'
import { paymentBreakdown, PaymentOptions, usePaymentChoice } from './PaymentOptions'

/**
 * Récapitulatif du panier et de la commande. Le choix de paiement y est fait
 * (tout en mensuel par défaut avec un téléphone et un forfait), et les
 * montants affichés suivent ce choix.
 */
export function CartSummary({
  cta,
  deliveryPrice = 0,
  showPayment = true,
  children,
}: {
  cta?: { href: string; label: string }
  deliveryPrice?: number
  showPayment?: boolean
  children?: React.ReactNode
}) {
  const { todayTotal, monthlyTotal, savings, lines, tradeIn } = useCart()
  const { t, fp, perMonth } = useT()
  const hasMonthly = lines.some((l) => l.monthly)
  const hasPhone = lines.some((l) => l.product.kind === 'phone')
  const total = todayTotal + deliveryPrice
  const choice = usePaymentChoice(total)
  const split = paymentBreakdown(choice, total, monthlyTotal)
  const spread = split.months > 1

  return (
    <aside className="lg:sticky lg:top-36 lg:self-start" aria-label={t('Récapitulatif', 'Summary')}>
      <div className="card-o p-6">
        <h2 className="h3">{t('Récapitulatif', 'Summary')}</h2>
        <dl className="m-0 grid gap-3">
          <div className="flex justify-between">
            <dt>{t('Articles', 'Items')}</dt>
            <dd className="m-0 font-bold">{fp(todayTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('Livraison', 'Delivery')}</dt>
            <dd className="m-0 font-bold">{deliveryPrice ? fp(deliveryPrice) : t('Offerte', 'Free')}</dd>
          </div>
          {savings > 0 && (
            <div className="flex justify-between text-positive">
              <dt>{t('Remises forfait', 'Plan discounts')}</dt>
              <dd className="m-0 font-bold">−{fp(savings)}</dd>
            </div>
          )}
          {hasMonthly && (
            <div className="flex justify-between">
              <dt>{t('Forfaits et options', 'Plans and options')}</dt>
              <dd className="m-0 font-bold">{fp(monthlyTotal)}{perMonth}</dd>
            </div>
          )}
        </dl>

        {showPayment && <PaymentOptions total={total} />}

        <dl className="m-0 mt-5 grid gap-3 border-t-1 border-line pt-4">
          {spread && choice.plan === '24x' ? (
            <>
              <div className="flex items-baseline justify-between">
                <dt className="font-bold">{t(`Chaque mois pendant ${split.months} mois`, `Every month for ${split.months} months`)}</dt>
                <dd className="price m-0 text-[2rem]">{fp(split.monthlyDuring)}</dd>
              </div>
              {hasMonthly && (
                <div className="flex items-baseline justify-between text-[0.875rem] text-muted">
                  <dt>{t('Ensuite, forfait seul', 'Then plan only')}</dt>
                  <dd className="m-0 font-bold">{fp(monthlyTotal)}{perMonth}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between text-[0.875rem] text-muted">
                <dt>{t('Coût total de l’appareil', 'Total device cost')}</dt>
                <dd className="m-0">{fp(total)}, {t('sans frais', 'interest-free')}</dd>
              </div>
            </>
          ) : spread ? (
            <>
              <div className="flex items-baseline justify-between">
                <dt className="font-bold">{t('À payer aujourd’hui', 'To pay today')}</dt>
                <dd className="price m-0 text-[2rem]">{fp(split.today)}</dd>
              </div>
              <div className="flex items-baseline justify-between text-[0.875rem]">
                <dt>{t(`Puis ${split.months - 1} × avec ${PROVIDER_NAME[choice.provider]}`, `Then ${split.months - 1} × with ${PROVIDER_NAME[choice.provider]}`)}</dt>
                <dd className="m-0 font-bold">{fp(split.instalment)}</dd>
              </div>
              {hasMonthly && (
                <div className="flex items-baseline justify-between">
                  <dt>{t('Et chaque mois', 'And every month')}</dt>
                  <dd className="m-0 text-[1.25rem] font-bold">{fp(monthlyTotal)}{perMonth}</dd>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-baseline justify-between">
                <dt className="font-bold">{t('À payer aujourd’hui', 'To pay today')}</dt>
                <dd className="price m-0 text-[2rem]">{fp(total)}</dd>
              </div>
              {hasMonthly && (
                <div className="flex items-baseline justify-between">
                  <dt>{t('Puis chaque mois', 'Then every month')}</dt>
                  <dd className="m-0 text-[1.25rem] font-bold">{fp(monthlyTotal)}{perMonth}</dd>
                </div>
              )}
            </>
          )}
          {hasPhone && tradeIn && (
            <div className="flex items-baseline justify-between border-t-1 border-line-muted pt-3 text-[0.875rem]">
              <dt>{t(`Reprise estimée de votre ${tradeIn.label}, versée après contrôle`, `Estimated trade-in for your ${tradeIn.label}, paid after inspection`)}</dt>
              <dd className="m-0 font-bold text-positive">−{fp(tradeIn.value)}</dd>
            </div>
          )}
        </dl>
        {hasMonthly && <p className="mb-0 mt-3 text-[0.875rem] text-muted">{t('Le premier mois de forfait est prélevé après l’activation de la ligne.', 'The first month of your plan is charged once the line is active.')}</p>}
        {children}
        {cta && (
          <Link href={cta.href} className="btn btn-brand mt-6 w-full">
            {cta.label}
          </Link>
        )}
      </div>
      <ul className="m-0 mt-4 grid list-none gap-2 px-1 text-[0.875rem] text-muted">
        <li>{t('Paiement sécurisé, 3D Secure', 'Secure payment, 3D Secure')}</li>
        <li>{t(`4, 12 ou ${INSTALLMENT_MONTHS} fois sans frais, accessoires compris`, `4, 12 or ${INSTALLMENT_MONTHS} interest-free instalments, accessories included`)}</li>
        <li>{t('14 jours pour changer d’avis', '14 days to change your mind')}</li>
      </ul>
    </aside>
  )
}
