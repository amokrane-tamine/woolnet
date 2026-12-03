'use client'

import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import { installment, PAYMENT_MONTHS, type PaymentChoice, paymentAvailable, PROVIDER_NAME } from '@/lib/pricing'
import { track } from '@/lib/track'

type Option = { key: string; choice: PaymentChoice; title: string; detail: string; tag?: string }

/** Ce que le client paie selon la formule choisie : aujourd'hui, puis chaque mois */
export function paymentBreakdown(choice: PaymentChoice, total: number, monthlyPlans: number) {
  const months = PAYMENT_MONTHS[choice.plan]
  const instalment = months > 1 ? installment(total, months) : total
  return {
    months,
    today: instalment,
    instalment,
    // Pendant l'étalement : la mensualité du téléphone s'ajoute aux forfaits et assurances
    monthlyDuring: months > 1 ? instalment + monthlyPlans : monthlyPlans,
  }
}

const sameChoice = (a: PaymentChoice, b: PaymentChoice) => a.plan === b.plan && a.provider === b.provider

/**
 * Choix de la façon de payer, au panier et à la commande.
 * Avec un téléphone cher et un forfait, le total « tout en mensuel » est
 * proposé en premier et choisi par défaut ; le comptant avec le forfait vient
 * en second, puis Klarna et PayPal en 4 ou 12 fois.
 */
export function PaymentOptions({ total, name = 'payment' }: { total: number; name?: string }) {
  const { payment, setPayment, monthlyTotal, lines } = useCart()
  const { t, fp } = useT()
  const hasMonthly = monthlyTotal > 0
  const hasDevice = lines.some((l) => l.product.kind === 'phone' || l.product.kind === 'iot')

  const options: Option[] = []
  const all24: Option = {
    key: '24x-abrodia',
    choice: { plan: '24x', provider: 'abrodia' },
    title: hasMonthly ? t('Tout en mensuel', 'All monthly') : t('En 24 fois sans frais', 'In 24 interest-free instalments'),
    detail: hasMonthly
      ? t(
          `${fp(installment(total) + monthlyTotal)}/mois pendant 24 mois, appareil et forfait compris, puis ${fp(monthlyTotal)}/mois`,
          `${fp(installment(total) + monthlyTotal)}/month for 24 months, device and plan included, then ${fp(monthlyTotal)}/month`,
        )
      : t(`${fp(installment(total))}/mois pendant 24 mois`, `${fp(installment(total))}/month for 24 months`),
    tag: hasMonthly && hasDevice ? t('Le plus simple', 'Simplest') : undefined,
  }
  const cash: Option = {
    key: 'comptant-carte',
    choice: { plan: 'comptant', provider: 'carte' },
    title: hasMonthly ? t('Comptant + forfait', 'Upfront + plan') : t('En une fois', 'In one payment'),
    detail: hasMonthly
      ? t(`${fp(total)} aujourd’hui, puis ${fp(monthlyTotal)}/mois`, `${fp(total)} today, then ${fp(monthlyTotal)}/month`)
      : t(`${fp(total)} aujourd’hui`, `${fp(total)} today`),
  }
  const financed = (months: 4 | 12, provider: 'klarna' | 'paypal'): Option => ({
    key: `${months}x-${provider}`,
    choice: { plan: months === 4 ? '4x' : '12x', provider },
    title: t(`${months} fois sans frais avec ${PROVIDER_NAME[provider]}`, `${months} interest-free payments with ${PROVIDER_NAME[provider]}`),
    detail: t(`${months} × ${fp(installment(total, months))}`, `${months} × ${fp(installment(total, months))}`) +
      (hasMonthly ? t(`, plus ${fp(monthlyTotal)}/mois de forfait`, `, plus ${fp(monthlyTotal)}/month for the plan`) : ''),
  })

  if (paymentAvailable('24x', total) && hasMonthly && hasDevice) options.push(all24, cash)
  else {
    options.push(cash)
    if (paymentAvailable('24x', total)) options.push(all24)
  }
  if (paymentAvailable('4x', total)) options.push(financed(4, 'klarna'), financed(4, 'paypal'))
  if (paymentAvailable('12x', total)) options.push(financed(12, 'klarna'))

  if (total <= 0) return null
  const current = options.find((o) => sameChoice(o.choice, payment)) ?? options[0]

  return (
    <fieldset className="mt-5">
      <legend className="filter-title">{t('Comment souhaitez-vous payer ?', 'How would you like to pay?')}</legend>
      <div className="grid gap-2">
        {options.map((option) => (
          <label key={option.key} className="choice">
            <input
              type="radio"
              name={name}
              checked={option.key === current.key}
              onChange={() => {
                setPayment(option.choice)
                track({ event: 'payment_choice', placement: 'panier', choice: option.key })
              }}
            />
            <span>
              <span className="flex flex-wrap items-center gap-2 font-bold">
                {option.title}
                {option.tag && <span className="tag tag-small tag-accent">{option.tag}</span>}
              </span>
              <span className="text-[0.875rem] text-muted">{option.detail}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mb-0 mt-2 text-[0.75rem] text-muted">
        {t('Paiements simulés sur ce site de démonstration. Financement sous réserve d’acceptation.', 'Payments are simulated on this demo site. Financing subject to approval.')}
      </p>
    </fieldset>
  )
}

/** Choix effectif, en tenant compte des formules possibles pour ce montant */
export function usePaymentChoice(total: number): PaymentChoice {
  const { payment } = useCart()
  return paymentAvailable(payment.plan, total) ? payment : { plan: 'comptant', provider: 'carte' }
}
