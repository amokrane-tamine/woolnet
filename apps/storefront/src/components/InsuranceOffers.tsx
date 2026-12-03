'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { useT } from '@/lib/locale-client'
import { insuranceName } from '@/lib/names'
import { insurancePrice } from '@/lib/pricing'
import { track } from '@/lib/track'
import type { Product } from '@/lib/types'
import { DetailsDialog } from './DetailsDialog'

/**
 * Les deux formules d'assurance, chacune avec son bouton « Souscrire », puis
 * le parcours de souscription : avec un nouveau téléphone (on passe par la
 * fiche, où le prix exact est calculé), ou pour un téléphone déjà acheté chez
 * Orange Abrodia, dans les 30 jours (demande simulée).
 */
export function InsuranceOffers({ insurances, phones }: { insurances: Product[]; phones: Product[] }) {
  const { t, fp, perMonth } = useT()
  const formRef = useRef<HTMLElement>(null)
  const [selected, setSelected] = useState(insurances.find((i) => i.recommended)?.handle ?? insurances[0]?.handle)
  const [hasPhone, setHasPhone] = useState<boolean | null>(null)
  const [phoneHandle, setPhoneHandle] = useState('')
  const [order, setOrder] = useState('')
  const [errors, setErrors] = useState<{ phone?: string; order?: string }>({})
  const [done, setDone] = useState(false)

  const insurance = insurances.find((i) => i.handle === selected)
  const phone = phones.find((p) => p.handle === phoneHandle)
  const price = insurance && phone ? insurancePrice(insurance, phone.variants[0]) : undefined

  const choose = (handle: string) => {
    setSelected(handle)
    setDone(false)
    track({ event: 'cross_sell_view', placement: 'fiche', offer: 'souscription-assurance', product: handle })
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!phoneHandle) next.phone = t('Choisissez votre téléphone.', 'Choose your phone.')
    if (!/^OA-?\d{6,}$/i.test(order.trim())) next.order = t('Le numéro de commande commence par OA, par exemple OA-123456.', 'The order number starts with OA, for example OA-123456.')
    setErrors(next)
    if (Object.keys(next).length) return
    track({ event: 'cross_sell_add', placement: 'confirmation', offer: 'assurance-apres-achat', product: selected })
    setDone(true)
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        {insurances.map((item) => (
          <article key={item.handle} className={`card-o flex flex-col p-8 ${item.recommended ? 'border-line-strong' : ''}`}>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h2 className="h2 mb-0">{insuranceName(item)}</h2>
              {item.recommended && <span className="tag tag-small tag-accent">{t('Recommandée', 'Recommended')}</span>}
            </div>
            <p className="text-muted">{item.tagline}</p>
            <p className="mb-0 mt-5">
              <span className="text-[0.875rem] text-muted">{t('Dès', 'From')} </span>
              <span className="price text-[2.5rem]">{fp(item.tiers?.[0]?.price ?? item.price)}</span>
              <span className="font-bold">{perMonth}</span>
            </p>
            <p className="text-[0.875rem] text-muted">
              {t('Téléphone jusqu’à 500 €. Au-delà :', 'Phone up to €500. Above that:')} {fp(item.tiers?.[1]?.price ?? item.price)}{perMonth}.
            </p>
            <ul className="grid gap-2 pl-5">
              {item.highlights?.map((h) => <li key={h} className="font-bold">{h}</li>)}
            </ul>
            <div className="mt-auto flex flex-wrap items-center gap-4 pt-6">
              <button type="button" className="btn btn-brand" onClick={() => choose(item.handle)}>
                {t('Souscrire', 'Subscribe')}
              </button>
              <DetailsDialog product={item} priceLine={`${t('Dès', 'From')} ${fp(item.tiers?.[0]?.price ?? item.price)}${perMonth}`} />
            </div>
          </article>
        ))}
      </div>

      <section ref={formRef} id="souscrire" data-guide="insurance-after-purchase" className="mt-10 scroll-mt-32 card-o p-6 md:p-8" aria-labelledby="souscrire-title">
        <h2 id="souscrire-title" className="h3">
          {t('Souscrire', 'Subscribe to')} {insurance ? insuranceName(insurance) : ''}
        </h2>

        <fieldset className="mt-4">
          <legend className="filter-title">{t('Formule', 'Cover')}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {insurances.map((item) => (
              <label key={item.handle} className="choice">
                <input type="radio" name="formule" checked={selected === item.handle} onChange={() => { setSelected(item.handle); setDone(false) }} />
                <span className="font-bold">{insuranceName(item)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="filter-title">{t('Votre téléphone', 'Your phone')}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="choice">
              <input type="radio" name="has-phone" checked={hasPhone === false} onChange={() => setHasPhone(false)} />
              <span>
                <span className="block font-bold">{t('J’achète un téléphone', 'I’m buying a phone')}</span>
                <span className="text-[0.875rem] text-muted">{t('L’assurance s’ajoute sur sa fiche, au prix exact', 'Insurance is added on its page, at the exact price')}</span>
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="has-phone" checked={hasPhone === true} onChange={() => setHasPhone(true)} />
              <span>
                <span className="block font-bold">{t('J’ai déjà mon téléphone', 'I already have my phone')}</span>
                <span className="text-[0.875rem] text-muted">{t('Acheté chez Orange Abrodia il y a moins de 30 jours', 'Bought from Orange Abrodia less than 30 days ago')}</span>
              </span>
            </label>
          </div>
        </fieldset>

        {hasPhone === false && (
          <div className="mt-6">
            <Link href="/telephones" className="btn btn-strong">{t('Choisir un téléphone', 'Choose a phone')}</Link>
          </div>
        )}

        {hasPhone === true && !done && (
          <form noValidate onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="select-input">
              <div className="select-input-container select-input-container-outlined">
                <label htmlFor="ins-phone">{t('Modèle', 'Model')}</label>
                <select id="ins-phone" className="select-input-field" value={phoneHandle} onChange={(e) => setPhoneHandle(e.target.value)} aria-invalid={errors.phone ? 'true' : undefined} aria-describedby={errors.phone ? 'ins-phone-error' : undefined}>
                  <option value="" disabled />
                  {phones.map((p) => (
                    <option key={p.handle} value={p.handle}>{p.title}</option>
                  ))}
                </select>
              </div>
              {errors.phone && <p id="ins-phone-error" className="error-text">{errors.phone}</p>}
            </div>
            <div className="text-input">
              <div className="text-input-container text-input-container-outlined">
                <label htmlFor="ins-order">{t('Numéro de commande', 'Order number')}</label>
                <input id="ins-order" className="text-input-field" placeholder=" " value={order} onChange={(e) => setOrder(e.target.value)} aria-invalid={errors.order ? 'true' : undefined} aria-describedby={errors.order ? 'ins-order-error' : 'ins-order-hint'} />
              </div>
              {errors.order ? (
                <p id="ins-order-error" className="error-text">{errors.order}</p>
              ) : (
                <p id="ins-order-hint" className="helper-text">{t('Sur votre e-mail de confirmation, par exemple OA-123456', 'In your confirmation email, for example OA-123456')}</p>
              )}
            </div>
            {price !== undefined && (
              <p className="mb-0 sm:col-span-2">
                {t('Prix pour ce téléphone :', 'Price for this phone:')} <strong>{fp(price)}{perMonth}</strong>
              </p>
            )}
            <div className="sm:col-span-2">
              <button type="submit" className="btn btn-brand">{t('Valider ma souscription', 'Confirm my subscription')}</button>
              <p className="mb-0 mt-2 text-[0.75rem] text-muted">{t('Demande simulée sur ce site de démonstration.', 'Simulated request on this demo site.')}</p>
            </div>
          </form>
        )}

        {done && insurance && phone && (
          <div className="alert alert-positive mt-6" role="status">
            <div className="alert-icon"><p className="visually-hidden">{t('Succès', 'Success')}</p></div>
            <p className="alert-label">
              {t(
                `C’est fait : votre ${phone.title} est couvert par l’${insurance.title} pour ${fp(price ?? 0)}/mois. La notice arrive par e-mail.`,
                `Done: your ${phone.title} is covered by ${insurance.title} for ${fp(price ?? 0)}/month. The policy document is on its way by email.`,
              )}
            </p>
          </div>
        )}
      </section>
    </>
  )
}
