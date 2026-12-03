'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useT } from '@/lib/locale-client'
import { track } from '@/lib/track'

/**
 * Assurance proposée après l'achat (bonne pratique France, Pologne, Roumanie) :
 * le client qui l'a refusée au moment de payer garde 30 jours pour y revenir,
 * sans peser sur la vente principale.
 */
export function InsuranceReminder() {
  const [scheduled, setScheduled] = useState(false)
  const { t } = useT()
  useEffect(() => {
    track({ event: 'cross_sell_view', placement: 'confirmation', offer: 'assurance-apres-achat' })
  }, [])
  return (
    <section className="mt-8 bg-warm p-6" aria-labelledby="after-title">
      <h2 id="after-title" className="h4 mb-1">{t('Votre téléphone n’est pas assuré', 'Your phone is not insured')}</h2>
      <p>
        {t('Vous avez encore 30 jours pour le protéger contre la casse et le vol, au prix fixé pour votre téléphone, depuis votre espace client ou par téléphone.', 'You still have 30 days to protect it against damage and theft, at the price set for your phone, from your account or by phone.')}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/assurances" className="btn btn-strong">{t('Découvrir l’assurance', 'Discover insurance')}</Link>
        {scheduled ? (
          <p className="mb-0 font-bold text-positive" role="status">{t('C’est noté : un SMS vous le rappellera dans 7 jours.', 'Done: we will text you a reminder in 7 days.')}</p>
        ) : (
          <button
            type="button"
            className="btn btn-default"
            onClick={() => {
              setScheduled(true)
              track({ event: 'cross_sell_add', placement: 'confirmation', offer: 'rappel-assurance-sms' })
            }}
          >
            {t('Me le rappeler par SMS', 'Remind me by text')}
          </button>
        )}
      </div>
    </section>
  )
}
