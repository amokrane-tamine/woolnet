/**
 * Reprise de l'ancien téléphone : estimation déclarative en quatre questions,
 * affichée sur la fiche du téléphone et déduite du prix montré.
 * Le montant est versé par virement après contrôle de l'appareil : il ne
 * réduit pas le montant payé à la commande.
 */

export type TradeInModel = { id: string; label: string; brand: string; value: number }

export const TRADE_IN_MODELS: TradeInModel[] = [
  { id: 'nova-s4', label: 'Nova S4', brand: 'Nova', value: 32000 },
  { id: 'nova-s3', label: 'Nova S3', brand: 'Nova', value: 21000 },
  { id: 'nova-a2', label: 'Nova A2', brand: 'Nova', value: 9000 },
  { id: 'kestrel-pro-11', label: 'Kestrel Pro 11', brand: 'Kestrel', value: 26000 },
  { id: 'kestrel-pro-10', label: 'Kestrel Pro 10', brand: 'Kestrel', value: 16000 },
  { id: 'kestrel-lite-2', label: 'Kestrel Lite 2', brand: 'Kestrel', value: 6000 },
  { id: 'orbis-one', label: 'Orbis One', brand: 'Orbis', value: 11000 },
  { id: 'autre', label: 'Autre modèle / Other model', brand: 'Autre', value: 2000 },
]

export const TRADE_IN_QUESTIONS = [
  { id: 'power', fr: 'Il s’allume et se recharge normalement', en: 'It turns on and charges normally', penalty: 1 },
  { id: 'screen', fr: 'L’écran est intact, sans fissure', en: 'The screen is intact, with no cracks', penalty: 0.5 },
  { id: 'body', fr: 'La coque est sans rayure profonde ni choc', en: 'The body has no deep scratches or dents', penalty: 0.2 },
] as const

export type TradeInAnswers = Partial<Record<(typeof TRADE_IN_QUESTIONS)[number]['id'], boolean>>

export type TradeIn = { modelId: string; label: string; value: number }

/** Estimation en centimes, arrondie à l'euro ; 0 si l'appareil ne s'allume pas */
export function estimateTradeIn(modelId: string, answers: TradeInAnswers) {
  const model = TRADE_IN_MODELS.find((m) => m.id === modelId)
  if (!model) return 0
  let factor = 1
  for (const question of TRADE_IN_QUESTIONS) {
    if (answers[question.id] === false) factor -= question.penalty
  }
  return Math.max(0, Math.round((model.value * Math.max(factor, 0)) / 100) * 100)
}
