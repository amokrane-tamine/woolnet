'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { placeOrder, type CheckoutInput } from '@/lib/actions'
import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import { PROVIDER_NAME } from '@/lib/pricing'
import { track } from '@/lib/track'
import { CartSummary } from './CartSummary'
import { paymentBreakdown, PaymentOptions, usePaymentChoice } from './PaymentOptions'

const EXPRESS_PRICE = 490

type Errors = Partial<Record<string, string>>

function Field({
  name,
  label,
  error,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; error?: string; hint?: string }) {
  const describedBy = [hint && !error && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="text-input">
      <div className="text-input-container text-input-container-outlined">
        <label htmlFor={name}>{label}</label>
        <input id={name} name={name} className="text-input-field" placeholder=" " aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...props} />
      </div>
      {hint && !error && <p id={`${name}-hint`} className="helper-text">{hint}</p>}
      {error && <p id={`${name}-error`} className="error-text">{error}</p>}
    </div>
  )
}

export function CheckoutForm() {
  const { ready, lines, todayTotal, monthlyTotal, clear, tradeIn } = useCart()
  const { t, fp } = useT()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState('')
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard')
  const [keepNumber, setKeepNumber] = useState(false)

  const hasPlan = lines.some((l) => l.product.kind === 'plan')
  const hasInsurance = lines.some((l) => l.product.kind === 'insurance')
  const deliveryPrice = delivery === 'express' ? EXPRESS_PRICE : 0
  const total = todayTotal + deliveryPrice
  const choice = usePaymentChoice(total)
  const split = paymentBreakdown(choice, total, monthlyTotal)
  const paymentMode = choice.plan
  const hasPhone = lines.some((l) => l.product.kind === 'phone')
  const uninsuredPhone = lines.some((l) => l.product.kind === 'phone' && !lines.some((i) => i.insuresLineId === l.id))

  if (!ready) return <p className="text-muted">{t('Chargement…', 'Loading…')}</p>
  if (!lines.length) {
    return (
      <div className="card-o p-10 text-center">
        <p className="h3">{t('Votre panier est vide', 'Your basket is empty')}</p>
        <Link href="/forfaits" className="btn btn-strong mt-4">{t('Voir les forfaits', 'See plans')}</Link>
      </div>
    )
  }

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (key: string) => String(data.get(key) ?? '').trim()
    const next: Errors = {}

    if (!/^\S+@\S+\.\S+$/.test(get('email'))) next.email = t('Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.', 'Enter a valid email address, for example name@example.com.')
    if (!get('firstName')) next.firstName = t('Saisissez votre prénom.', 'Enter your first name.')
    if (!get('lastName')) next.lastName = t('Saisissez votre nom.', 'Enter your last name.')
    if (!/^0[1-9](\s?\d{2}){4}$/.test(get('phone'))) next.phone = t('Saisissez un numéro à 10 chiffres, par exemple 06 12 34 56 78.', 'Enter a 10-digit number, for example 06 12 34 56 78.')
    if (!get('address1')) next.address1 = t('Saisissez votre adresse.', 'Enter your address.')
    if (!/^\d{5}$/.test(get('postalCode'))) next.postalCode = t('Le code postal contient 5 chiffres.', 'The postcode has 5 digits.')
    if (!get('city')) next.city = t('Saisissez votre ville.', 'Enter your town or city.')
    if (hasPlan && keepNumber) {
      if (!/^0[67](\s?\d{2}){4}$/.test(get('portNumber'))) next.portNumber = t('Saisissez le numéro mobile à conserver (06 ou 07).', 'Enter the mobile number to keep (06 or 07).')
      if (!/^[0-9A-Z]{12}$/i.test(get('rio').replace(/\s/g, ''))) next.rio = t('Le code RIO contient 12 caractères.', 'The transfer code (RIO) has 12 characters.')
    }
    if (!data.get('cgv')) next.cgv = t('Acceptez les conditions générales pour continuer.', 'Accept the terms and conditions to continue.')
    if (hasInsurance && !data.get('notice')) next.notice = t('Confirmez avoir lu la notice d’information de l’assurance.', 'Confirm you have read the insurance information notice.')

    setErrors(next)
    if (Object.keys(next).length) {
      const first = event.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)
      first?.focus()
      return
    }

    const input: CheckoutInput = {
      lines: lines.map(({ id, handle, sku, quantity, groupId, planHandle, insuresLineId }) => ({ id, handle, sku, quantity, groupId, planHandle, insuresLineId })),
      customer: { email: get('email'), firstName: get('firstName'), lastName: get('lastName'), phone: get('phone') },
      address: { address1: get('address1'), postalCode: get('postalCode'), city: get('city') },
      delivery,
      sim: (get('sim') as 'esim' | 'physique') || 'esim',
      portability: { keepNumber: hasPlan && keepNumber, number: get('portNumber') || undefined, rio: get('rio') || undefined },
      payment: paymentMode,
      paymentProvider: choice.provider,
      tradeIn: hasPhone && tradeIn ? { model: tradeIn.label, value: tradeIn.value } : undefined,
    }

    setServerError('')
    startTransition(async () => {
      const result = await placeOrder(input)
      if (!result.ok) {
        setServerError(result.error)
        return
      }
      track({ event: 'purchase', order: result.orderNumber, value: total, installments: paymentMode !== 'comptant' })
      const params = new URLSearchParams({
        n: result.orderNumber,
        mode: result.mode,
        email: input.customer.email,
        sim: input.sim,
        plan: hasPlan ? '1' : '0',
        assurer: uninsuredPhone ? '1' : '0',
        paiement: paymentMode,
        fournisseur: choice.provider,
      })
      clear()
      router.push(`/commande/confirmation?${params}`)
    })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="grid content-start gap-8">
        <section className="card-o p-6 md:p-8" aria-labelledby="step-contact">
          <h2 id="step-contact" className="h3">{t('Vos coordonnées', 'Your details')}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field name="email" label={t('E-mail', 'Email')} type="email" autoComplete="email" error={errors.email} hint={t('Pour le suivi de commande et votre QR code eSIM.', 'For order tracking and your eSIM QR code.')} />
            </div>
            <Field name="firstName" label={t('Prénom', 'First name')} autoComplete="given-name" error={errors.firstName} />
            <Field name="lastName" label={t('Nom', 'Last name')} autoComplete="family-name" error={errors.lastName} />
            <Field name="phone" label={t('Téléphone de contact', 'Contact phone')} type="tel" autoComplete="tel" inputMode="tel" error={errors.phone} />
          </div>
        </section>

        {hasPlan && (
          <section className="card-o p-6 md:p-8" aria-labelledby="step-line">
            <h2 id="step-line" className="h3">{t('Votre ligne', 'Your line')}</h2>
            <fieldset className="mt-5">
              <legend className="filter-title">{t('Type de carte SIM', 'SIM type')}</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="choice">
                  <input type="radio" name="sim" value="esim" defaultChecked />
                  <span><span className="block font-bold">eSIM</span><span className="text-[0.875rem] text-muted">{t('QR code par e-mail, ligne active en 10 minutes', 'QR code by email, line active in 10 minutes')}</span></span>
                </label>
                <label className="choice">
                  <input type="radio" name="sim" value="physique" />
                  <span><span className="block font-bold">{t('Carte SIM', 'SIM card')}</span><span className="text-[0.875rem] text-muted">{t('Livrée avec votre commande', 'Delivered with your order')}</span></span>
                </label>
              </div>
            </fieldset>
            <fieldset className="mt-6">
              <legend className="filter-title">{t('Votre numéro', 'Your number')}</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="choice">
                  <input type="radio" name="keep" checked={!keepNumber} onChange={() => setKeepNumber(false)} />
                  <span className="font-bold">{t('Nouveau numéro', 'New number')}</span>
                </label>
                <label className="choice">
                  <input type="radio" name="keep" checked={keepNumber} onChange={() => setKeepNumber(true)} />
                  <span className="font-bold">{t('Garder mon numéro', 'Keep my number')}</span>
                </label>
              </div>
            </fieldset>
            {keepNumber && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field name="portNumber" label={t('Numéro à conserver', 'Number to keep')} type="tel" inputMode="tel" error={errors.portNumber} />
                <Field name="rio" label={t('Code RIO', 'Transfer code (RIO)')} autoCapitalize="characters" maxLength={14} error={errors.rio} hint={t('Appelez le 3179 depuis votre ligne actuelle pour l’obtenir.', 'Call 3179 from your current line to get it.')} />
              </div>
            )}
            <p className="mb-0 mt-5 text-[0.875rem] text-muted">{t('Une pièce d’identité vous sera demandée à l’activation, comme pour toute ouverture de ligne mobile.', 'You will be asked for ID at activation, as for any new mobile line.')}</p>
          </section>
        )}

        <section className="card-o p-6 md:p-8" aria-labelledby="step-delivery">
          <h2 id="step-delivery" className="h3">{t('Livraison', 'Delivery')}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_10rem_1fr]">
            <div className="sm:col-span-3">
              <Field name="address1" label={t('Adresse', 'Address')} autoComplete="address-line1" error={errors.address1} />
            </div>
            <Field name="postalCode" label={t('Code postal', 'Postcode')} autoComplete="postal-code" inputMode="numeric" maxLength={5} error={errors.postalCode} />
            <div className="sm:col-span-2">
              <Field name="city" label={t('Ville', 'Town or city')} autoComplete="address-level2" error={errors.city} />
            </div>
          </div>
          <fieldset className="mt-6">
            <legend className="filter-title">{t('Mode de livraison', 'Delivery method')}</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="delivery" checked={delivery === 'standard'} onChange={() => setDelivery('standard')} />
                <span className="flex-1"><span className="block font-bold">{t('Standard, offerte', 'Standard, free')}</span><span className="text-[0.875rem] text-muted">{t('En 48 h à domicile', 'Home delivery in 48 h')}</span></span>
              </label>
              <label className="choice">
                <input type="radio" name="delivery" checked={delivery === 'express'} onChange={() => setDelivery('express')} />
                <span className="flex-1"><span className="block font-bold">Express, {fp(EXPRESS_PRICE)}</span><span className="text-[0.875rem] text-muted">{t('Demain si commandé avant 15 h', 'Tomorrow if ordered before 3 pm')}</span></span>
              </label>
            </div>
          </fieldset>
        </section>

        <section className="card-o p-6 md:p-8" aria-labelledby="step-payment">
          <h2 id="step-payment" className="h3">{t('Paiement', 'Payment')}</h2>
          <div className="alert alert-info">
            <div className="alert-icon" />
            <p className="alert-label">{t('Site de démonstration : le paiement est simulé, aucune donnée bancaire n’est demandée et aucun crédit n’est accordé.', 'Demo site: payment is simulated, no bank details are requested and no credit is granted.')}</p>
          </div>
          <PaymentOptions total={total} name="payment" />
          <div className="mt-5 grid gap-3">
            <label className="flex gap-3">
              <input type="checkbox" name="cgv" className="mt-1 h-5 w-5 accent-black" aria-describedby={errors.cgv ? 'cgv-error' : undefined} />
              <span>{t('J’accepte les conditions générales de vente et de service Orange Abrodia.', 'I accept the Orange Abrodia terms of sale and service.')}</span>
            </label>
            {errors.cgv && <p id="cgv-error" className="text-[0.875rem] font-bold text-negative">{errors.cgv}</p>}
            {hasInsurance && (
              <>
                <label className="flex gap-3">
                  <input type="checkbox" name="notice" className="mt-1 h-5 w-5 accent-black" aria-describedby={errors.notice ? 'notice-error' : undefined} />
                  <span>{t('J’ai lu la notice d’information et le document d’information produit de l’Assurance Mobile.', 'I have read the information notice and product information document for Mobile Insurance.')}</span>
                </label>
                {errors.notice && <p id="notice-error" className="text-[0.875rem] font-bold text-negative">{errors.notice}</p>}
              </>
            )}
          </div>
        </section>
      </div>

      <CartSummary deliveryPrice={deliveryPrice} showPayment={false}>
        {serverError && <p role="alert" className="error-text mt-4">{serverError}</p>}
        <button type="submit" disabled={pending} className="btn btn-brand mt-6 w-full">
          {pending
            ? t('Commande en cours…', 'Placing your order…')
            : paymentMode === '24x'
              ? t(`Commander, ${fp(split.monthlyDuring)}/mois`, `Order, ${fp(split.monthlyDuring)}/month`)
              : paymentMode === 'comptant'
                ? t(`Payer ${fp(total)} et commander`, `Pay ${fp(total)} and order`)
                : t(`Payer avec ${PROVIDER_NAME[choice.provider]}, ${fp(split.today)} aujourd’hui`, `Pay with ${PROVIDER_NAME[choice.provider]}, ${fp(split.today)} today`)}
        </button>
      </CartSummary>
    </form>
  )
}
