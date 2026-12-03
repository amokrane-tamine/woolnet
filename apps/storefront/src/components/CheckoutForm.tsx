'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { placeOrder, type CheckoutInput } from '@/lib/actions'
import { useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'
import { canPayInInstallments, installment, INSTALLMENT_MONTHS } from '@/lib/pricing'
import { track } from '@/lib/track'
import { CartSummary } from './CartSummary'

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
  const { ready, lines, todayTotal, clear, tradeIn } = useCart()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState('')
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard')
  const [keepNumber, setKeepNumber] = useState(false)
  const [payment, setPayment] = useState<'comptant' | '24x'>('comptant')

  const hasPlan = lines.some((l) => l.product.kind === 'plan')
  const hasInsurance = lines.some((l) => l.product.kind === 'insurance')
  const deliveryPrice = delivery === 'express' ? EXPRESS_PRICE : 0
  const total = todayTotal + deliveryPrice
  const financeable = canPayInInstallments(total)
  const paymentMode = financeable ? payment : 'comptant'
  const hasPhone = lines.some((l) => l.product.kind === 'phone')
  const uninsuredPhone = lines.some((l) => l.product.kind === 'phone' && !lines.some((i) => i.insuresLineId === l.id))

  if (!ready) return <p className="text-muted">Chargement…</p>
  if (!lines.length) {
    return (
      <div className="card-o p-10 text-center">
        <p className="h3">Votre panier est vide</p>
        <Link href="/forfaits" className="btn btn-strong mt-4">Voir les forfaits</Link>
      </div>
    )
  }

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const get = (key: string) => String(data.get(key) ?? '').trim()
    const next: Errors = {}

    if (!/^\S+@\S+\.\S+$/.test(get('email'))) next.email = 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr.'
    if (!get('firstName')) next.firstName = 'Saisissez votre prénom.'
    if (!get('lastName')) next.lastName = 'Saisissez votre nom.'
    if (!/^0[1-9](\s?\d{2}){4}$/.test(get('phone'))) next.phone = 'Saisissez un numéro à 10 chiffres, par exemple 06 12 34 56 78.'
    if (!get('address1')) next.address1 = 'Saisissez votre adresse.'
    if (!/^\d{5}$/.test(get('postalCode'))) next.postalCode = 'Le code postal contient 5 chiffres.'
    if (!get('city')) next.city = 'Saisissez votre ville.'
    if (hasPlan && keepNumber) {
      if (!/^0[67](\s?\d{2}){4}$/.test(get('portNumber'))) next.portNumber = 'Saisissez le numéro mobile à conserver (06 ou 07).'
      if (!/^[0-9A-Z]{12}$/i.test(get('rio').replace(/\s/g, ''))) next.rio = 'Le code RIO contient 12 caractères.'
    }
    if (!data.get('cgv')) next.cgv = 'Acceptez les conditions générales pour continuer.'
    if (hasInsurance && !data.get('notice')) next.notice = 'Confirmez avoir lu la notice d’information de l’assurance.'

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
      tradeIn: hasPhone && tradeIn ? { model: tradeIn.label, value: tradeIn.value } : undefined,
    }

    setServerError('')
    startTransition(async () => {
      const result = await placeOrder(input)
      if (!result.ok) {
        setServerError(result.error)
        return
      }
      track({ event: 'purchase', order: result.orderNumber, value: total, installments: paymentMode === '24x' })
      const params = new URLSearchParams({
        n: result.orderNumber,
        mode: result.mode,
        email: input.customer.email,
        sim: input.sim,
        plan: hasPlan ? '1' : '0',
        assurer: uninsuredPhone ? '1' : '0',
        paiement: paymentMode,
      })
      clear()
      router.push(`/commande/confirmation?${params}`)
    })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="grid content-start gap-8">
        <section className="card-o p-6 md:p-8" aria-labelledby="step-contact">
          <h2 id="step-contact" className="h3">Vos coordonnées</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field name="email" label="E-mail" type="email" autoComplete="email" error={errors.email} hint="Pour le suivi de commande et votre QR code eSIM." />
            </div>
            <Field name="firstName" label="Prénom" autoComplete="given-name" error={errors.firstName} />
            <Field name="lastName" label="Nom" autoComplete="family-name" error={errors.lastName} />
            <Field name="phone" label="Téléphone de contact" type="tel" autoComplete="tel" inputMode="tel" error={errors.phone} />
          </div>
        </section>

        {hasPlan && (
          <section className="card-o p-6 md:p-8" aria-labelledby="step-line">
            <h2 id="step-line" className="h3">Votre ligne</h2>
            <fieldset className="mt-5">
              <legend className="filter-title">Type de carte SIM</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="choice">
                  <input type="radio" name="sim" value="esim" defaultChecked />
                  <span><span className="block font-bold">eSIM</span><span className="text-[0.875rem] text-muted">QR code par e-mail, ligne active en 10 minutes</span></span>
                </label>
                <label className="choice">
                  <input type="radio" name="sim" value="physique" />
                  <span><span className="block font-bold">Carte SIM</span><span className="text-[0.875rem] text-muted">Livrée avec votre commande</span></span>
                </label>
              </div>
            </fieldset>
            <fieldset className="mt-6">
              <legend className="filter-title">Votre numéro</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="choice">
                  <input type="radio" name="keep" checked={!keepNumber} onChange={() => setKeepNumber(false)} />
                  <span className="font-bold">Nouveau numéro</span>
                </label>
                <label className="choice">
                  <input type="radio" name="keep" checked={keepNumber} onChange={() => setKeepNumber(true)} />
                  <span className="font-bold">Garder mon numéro</span>
                </label>
              </div>
            </fieldset>
            {keepNumber && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field name="portNumber" label="Numéro à conserver" type="tel" inputMode="tel" error={errors.portNumber} />
                <Field name="rio" label="Code RIO" autoCapitalize="characters" maxLength={14} error={errors.rio} hint="Appelez le 3179 depuis votre ligne actuelle pour l’obtenir." />
              </div>
            )}
            <p className="mb-0 mt-5 text-[0.875rem] text-muted">Une pièce d’identité vous sera demandée à l’activation, comme pour toute ouverture de ligne mobile.</p>
          </section>
        )}

        <section className="card-o p-6 md:p-8" aria-labelledby="step-delivery">
          <h2 id="step-delivery" className="h3">Livraison</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_10rem_1fr]">
            <div className="sm:col-span-3">
              <Field name="address1" label="Adresse" autoComplete="address-line1" error={errors.address1} />
            </div>
            <Field name="postalCode" label="Code postal" autoComplete="postal-code" inputMode="numeric" maxLength={5} error={errors.postalCode} />
            <div className="sm:col-span-2">
              <Field name="city" label="Ville" autoComplete="address-level2" error={errors.city} />
            </div>
          </div>
          <fieldset className="mt-6">
            <legend className="filter-title">Mode de livraison</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="delivery" checked={delivery === 'standard'} onChange={() => setDelivery('standard')} />
                <span className="flex-1"><span className="block font-bold">Standard, offerte</span><span className="text-[0.875rem] text-muted">En 48 h à domicile</span></span>
              </label>
              <label className="choice">
                <input type="radio" name="delivery" checked={delivery === 'express'} onChange={() => setDelivery('express')} />
                <span className="flex-1"><span className="block font-bold">Express, {formatPrice(EXPRESS_PRICE)}</span><span className="text-[0.875rem] text-muted">Demain si commandé avant 15 h</span></span>
              </label>
            </div>
          </fieldset>
        </section>

        <section className="card-o p-6 md:p-8" aria-labelledby="step-payment">
          <h2 id="step-payment" className="h3">Paiement</h2>
          <div className="alert alert-info">
            <div className="alert-icon" />
            <p className="alert-label">Site de démonstration : le paiement est simulé, aucune donnée bancaire n’est demandée et aucun crédit n’est accordé.</p>
          </div>
          <fieldset className="mt-5">
            <legend className="filter-title">Comment souhaitez-vous payer {formatPrice(total)} ?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="payment" checked={paymentMode === 'comptant'} onChange={() => setPayment('comptant')} />
                <span><span className="block font-bold">En une fois</span><span className="text-[0.875rem] text-muted">{formatPrice(total)} aujourd’hui</span></span>
              </label>
              <label className={`choice ${financeable ? '' : 'opacity-50'}`}>
                <input type="radio" name="payment" disabled={!financeable} checked={paymentMode === '24x'} onChange={() => setPayment('24x')} />
                <span>
                  <span className="block font-bold">En {INSTALLMENT_MONTHS} fois sans frais</span>
                  <span className="text-[0.875rem] text-muted">
                    {financeable ? `${formatPrice(installment(total))}/mois, téléphone, accessoires et objets compris` : 'À partir de 100 € d’achat'}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
          <div className="mt-5 grid gap-3">
            <label className="flex gap-3">
              <input type="checkbox" name="cgv" className="mt-1 h-5 w-5 accent-black" aria-describedby={errors.cgv ? 'cgv-error' : undefined} />
              <span>J’accepte les conditions générales de vente et de service Orange Abrodia.</span>
            </label>
            {errors.cgv && <p id="cgv-error" className="text-[0.875rem] font-bold text-negative">{errors.cgv}</p>}
            {hasInsurance && (
              <>
                <label className="flex gap-3">
                  <input type="checkbox" name="notice" className="mt-1 h-5 w-5 accent-black" aria-describedby={errors.notice ? 'notice-error' : undefined} />
                  <span>J’ai lu la notice d’information et le document d’information produit de l’Assurance Mobile.</span>
                </label>
                {errors.notice && <p id="notice-error" className="text-[0.875rem] font-bold text-negative">{errors.notice}</p>}
              </>
            )}
          </div>
        </section>
      </div>

      <CartSummary deliveryPrice={deliveryPrice}>
        {serverError && <p role="alert" className="error-text mt-4">{serverError}</p>}
        <button type="submit" disabled={pending} className="btn btn-brand mt-6 w-full">
          {pending
            ? 'Commande en cours…'
            : paymentMode === '24x'
              ? `Commander, ${formatPrice(installment(total))}/mois`
              : `Payer ${formatPrice(total)} et commander`}
        </button>
      </CartSummary>
    </form>
  )
}
