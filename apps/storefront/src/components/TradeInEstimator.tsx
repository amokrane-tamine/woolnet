'use client'

import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import { estimateTradeIn, TRADE_IN_MODELS, TRADE_IN_QUESTIONS, type TradeInAnswers } from '@/lib/tradein'
import { track } from '@/lib/track'

/**
 * Reprise de l'ancien téléphone, estimée sur la fiche (bonne pratique France,
 * Pologne) : le client connaît la valeur avant de payer, ce qui baisse le prix
 * perçu du nouveau téléphone et libère du budget pour les accessoires.
 */
export function TradeInEstimator({ phonePrice }: { phonePrice: number }) {
  const { tradeIn, setTradeIn } = useCart()
  const { t, fp } = useT()
  const [open, setOpen] = useState(false)
  const [modelId, setModelId] = useState(tradeIn?.modelId ?? '')
  const [answers, setAnswers] = useState<TradeInAnswers>({})
  const complete = Boolean(modelId) && TRADE_IN_QUESTIONS.every((q) => answers[q.id] !== undefined)
  const estimate = complete ? estimateTradeIn(modelId, answers) : 0

  if (tradeIn && !open) {
    return (
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 bg-positive-bg p-4" data-guide="trade-in">
        <p className="mb-0">
          <strong>{t('Reprise estimée : ', 'Estimated trade-in: ')}{fp(tradeIn.value)}</strong> {t(`pour votre ${tradeIn.label}, versée par virement après contrôle.`, `for your ${tradeIn.label}, paid by bank transfer after inspection.`)}
        </p>
        <button type="button" className="link link-small" onClick={() => { setTradeIn(null); setOpen(true) }}>
          {t('Modifier', 'Change')}
        </button>
      </div>
    )
  }

  return (
    <section className="mt-8 card-o" aria-labelledby="reprise-title" data-guide="trade-in">
      <h2 id="reprise-title" className="mb-0">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-4 border-0 bg-transparent p-4 text-left text-[1rem] font-bold text-ink"
          aria-expanded={open}
          aria-controls="reprise"
          onClick={() => setOpen((v) => !v)}
        >
          <span>
            {t('Faites reprendre votre ancien téléphone', 'Trade in your old phone')}
            <span className="block text-[0.875rem] font-normal text-muted">{t('Estimation en quatre questions, jusqu’à', 'Estimate in four questions, up to')} {fp(TRADE_IN_MODELS[0].value)}</span>
          </span>
          <span aria-hidden="true" className="text-[1.5rem] leading-none">{open ? '−' : '+'}</span>
        </button>
      </h2>
      {open && (
        <div id="reprise" className="grid gap-4 border-t-1 border-line-muted p-4">
          <div className="select-input">
            <div className="select-input-container select-input-container-outlined">
              <label htmlFor="reprise-modele">1. {t('Votre modèle actuel', 'Your current model')}</label>
              <select id="reprise-modele" className="select-input-field" value={modelId} onChange={(e) => setModelId(e.target.value)}>
                <option value="" disabled />
                {TRADE_IN_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>
          {TRADE_IN_QUESTIONS.map((question, index) => (
            <fieldset key={question.id}>
              <legend className="mb-1 text-[0.875rem] font-bold">{index + 2}. {t(question.fr, question.en)}</legend>
              <div className="flex gap-2">
                {[true, false].map((value) => (
                  <label key={String(value)} className="choice min-w-24 items-center py-2">
                    <input
                      type="radio"
                      name={`reprise-${question.id}`}
                      checked={answers[question.id] === value}
                      onChange={() => setAnswers((a) => ({ ...a, [question.id]: value }))}
                    />
                    <span>{value ? t('Oui', 'Yes') : t('Non', 'No')}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {complete && (
            <div className="bg-page-2 p-4" role="status">
              <p className="mb-1">
                {t('Estimation : ', 'Estimate: ')}<strong className="text-[1.25rem]">{fp(estimate)}</strong>
              </p>
              <p className="mb-0 text-[0.875rem] text-muted">
                {estimate > 0
                  ? t(`Soit un téléphone à ${fp(Math.max(phonePrice - estimate, 0))} après reprise. Le montant est versé par virement après contrôle de l’appareil.`, `That makes your phone ${fp(Math.max(phonePrice - estimate, 0))} after trade-in. The amount is paid by bank transfer once the device has been inspected.`)
                  : t('Un téléphone qui ne s’allume plus n’a pas de valeur de reprise, mais nous le recyclons gratuitement.', 'A phone that no longer turns on has no trade-in value, but we recycle it for free.')}
              </p>
            </div>
          )}
          <button
            type="button"
            className="btn btn-strong"
            disabled={!complete || estimate === 0}
            onClick={() => {
              const model = TRADE_IN_MODELS.find((m) => m.id === modelId)!
              setTradeIn({ modelId, label: model.label, value: estimate })
              track({ event: 'trade_in_estimate', model: modelId, value: estimate })
              setOpen(false)
            }}
          >
            {t('Utiliser cette estimation', 'Use this estimate')}
          </button>
        </div>
      )}
    </section>
  )
}
