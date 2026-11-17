'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { placeOrder, type CheckoutInput } from '@/lib/actions'
import { useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'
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
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...props} />
      {hint && <p id={`${name}-hint`} className="hint">{hint}</p>}
      {error && <p id={`${name}-error`} className="error">{error}</p>}
    </div>
  )
}

export function CheckoutForm() {
  const { ready, lines, todayTotal, clear } = useCart()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState('')
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard')
  const [keepNumber, setKeepNumber] = useState(false)

  const hasPlan = lines.some((l) => l.product.kind === 'plan')
  const hasInsurance = lines.some((l) => l.product.kind === 'insurance')
  const deliveryPrice = delivery === 'express' ? EXPRESS_PRICE : 0

  if (!ready) return <p className="text-encre-soft">Chargement…</p>
  if (!lines.length) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center">
        <p className="font-display text-3xl font-bold">Votre panier est vide</p>
        <Link href="/forfaits" className="btn btn-primary mt-6">Voir les forfaits</Link>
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
    }

    setServerError('')
    startTransition(async () => {
      const result = await placeOrder(input)
      if (!result.ok) {
        setServerError(result.error)
        return
      }
      const params = new URLSearchParams({ n: result.orderNumber, mode: result.mode, email: input.customer.email, sim: input.sim, plan: hasPlan ? '1' : '0' })
      clear()
      router.push(`/commande/confirmation?${params}`)
    })
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="grid content-start gap-8">
        <section className="rounded-3xl bg-white p-6 md:p-8" aria-labelledby="step-contact">
          <h2 id="step-contact" className="text-2xl">Vos coordonnées</h2>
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
          <section className="rounded-3xl bg-white p-6 md:p-8" aria-labelledby="step-line">
            <h2 id="step-line" className="text-2xl">Votre ligne</h2>
            <fieldset className="mt-5">
              <legend className="font-bold">Type de carte SIM</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="choice">
                  <input type="radio" name="sim" value="esim" defaultChecked />
                  <span><span className="block font-bold">eSIM</span><span className="text-sm text-encre-soft">QR code par e-mail, ligne active en 10 minutes</span></span>
                </label>
                <label className="choice">
                  <input type="radio" name="sim" value="physique" />
                  <span><span className="block font-bold">Carte SIM</span><span className="text-sm text-encre-soft">Livrée avec votre commande</span></span>
                </label>
              </div>
            </fieldset>
            <fieldset className="mt-6">
              <legend className="font-bold">Votre numéro</legend>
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
            <p className="mt-5 text-sm text-encre-soft">Une pièce d’identité vous sera demandée à l’activation, comme pour toute ouverture de ligne mobile.</p>
          </section>
        )}

        <section className="rounded-3xl bg-white p-6 md:p-8" aria-labelledby="step-delivery">
          <h2 id="step-delivery" className="text-2xl">Livraison</h2>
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
            <legend className="font-bold">Mode de livraison</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label className="choice">
                <input type="radio" name="delivery" checked={delivery === 'standard'} onChange={() => setDelivery('standard')} />
                <span className="flex-1"><span className="block font-bold">Standard, offerte</span><span className="text-sm text-encre-soft">En 48 h à domicile</span></span>
              </label>
              <label className="choice">
                <input type="radio" name="delivery" checked={delivery === 'express'} onChange={() => setDelivery('express')} />
                <span className="flex-1"><span className="block font-bold">Express, {formatPrice(EXPRESS_PRICE)}</span><span className="text-sm text-encre-soft">Demain si commandé avant 15 h</span></span>
              </label>
            </div>
          </fieldset>
        </section>

        <section className="rounded-3xl bg-white p-6 md:p-8" aria-labelledby="step-payment">
          <h2 id="step-payment" className="text-2xl">Paiement</h2>
          <p className="mt-3 rounded-2xl bg-citron-50 p-4">
            Site de démonstration : le paiement est simulé et aucune donnée bancaire n’est demandée.
          </p>
          <div className="mt-5 grid gap-3">
            <label className="flex gap-3">
              <input type="checkbox" name="cgv" className="mt-1 h-5 w-5 accent-myrtille" aria-describedby={errors.cgv ? 'cgv-error' : undefined} />
              <span>J’accepte les conditions générales de vente et de service Woolnet.</span>
            </label>
            {errors.cgv && <p id="cgv-error" className="text-sm font-bold text-alerte">{errors.cgv}</p>}
            {hasInsurance && (
              <>
                <label className="flex gap-3">
                  <input type="checkbox" name="notice" className="mt-1 h-5 w-5 accent-myrtille" aria-describedby={errors.notice ? 'notice-error' : undefined} />
                  <span>J’ai lu la notice d’information et le document d’information produit de Woolnet Protect.</span>
                </label>
                {errors.notice && <p id="notice-error" className="text-sm font-bold text-alerte">{errors.notice}</p>}
              </>
            )}
          </div>
        </section>
      </div>

      <CartSummary deliveryPrice={deliveryPrice}>
        {serverError && <p role="alert" className="mt-4 rounded-2xl bg-white p-3 text-sm font-bold text-alerte">{serverError}</p>}
        <button type="submit" disabled={pending} className="btn mt-6 w-full bg-pelote text-encre hover:bg-white disabled:opacity-60">
          {pending ? 'Commande en cours…' : `Payer ${formatPrice(todayTotal + deliveryPrice)} et commander`}
        </button>
      </CartSummary>
    </form>
  )
}
