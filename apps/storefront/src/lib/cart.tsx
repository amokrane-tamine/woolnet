'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { canLinkPlan, defaultPayment, devicePrice, insurancePrice, isMonthly, type PaymentChoice } from './pricing'
import type { TradeIn } from './tradein'
import type { Product, Variant } from './types'

/**
 * Panier Orange Abrodia, conservé dans le navigateur (localStorage).
 *
 * Un « pack » regroupe un forfait, l'appareil remisé et son assurance sous un
 * même groupId. À la commande, les lignes sont envoyées à Medusa qui recalcule
 * les prix (voir src/lib/actions.ts).
 */

export type CartLine = {
  id: string
  handle: string
  sku: string
  quantity: number
  groupId?: string
  /** Forfait qui donne droit à la remise sur cet appareil */
  planHandle?: string
  /** Ligne de l'appareil couvert par cette assurance */
  insuresLineId?: string
  /** Le client a refusé l'assurance sur la fiche : le tiroir ne la repropose pas */
  insuranceDeclined?: boolean
}

export type PricedLine = CartLine & {
  product: Product
  variant: Variant
  /** Prix unitaire en centimes (mensuel si monthly) */
  unitPrice: number
  /** Prix catalogue avant remise forfait */
  listPrice: number
  monthly: boolean
}

type LastAdded = { lineId: string; handle: string } | null

type CartContextValue = {
  ready: boolean
  lines: PricedLine[]
  count: number
  todayTotal: number
  monthlyTotal: number
  savings: number
  lastAdded: LastAdded
  dismissLastAdded: () => void
  addItem: (handle: string, sku: string, quantity?: number) => void
  addPlan: (planHandle: string) => void
  /**
   * Ajoute un appareil et ce qui l'accompagne. Avec existingPlanLineId, le forfait
   * déjà au panier est rattaché à l'appareil (et changé si planHandle diffère)
   * au lieu d'en ajouter un second.
   */
  addBundle: (input: { handle: string; sku: string; planHandle?: string; existingPlanLineId?: string; removePlanLineId?: string; insuranceHandle?: string; insuranceDeclined?: boolean; accessories?: { handle: string; sku: string }[] }) => void
  addInsurance: (deviceLineId: string, insuranceHandle: string) => void
  attachPlan: (deviceLineId: string, planHandle: string) => void
  /** Rattache au téléphone un forfait déjà présent dans le panier */
  attachExistingPlan: (deviceLineId: string, planLineId: string) => void
  changePlan: (planLineId: string, planHandle: string) => void
  setQuantity: (lineId: string, quantity: number) => void
  removeLine: (lineId: string) => void
  clear: () => void
  products: Product[]
  /** Reprise estimée de l'ancien téléphone, versée après contrôle */
  tradeIn: TradeIn | null
  setTradeIn: (tradeIn: TradeIn | null) => void
  /** Mode de paiement choisi, ou celui par défaut */
  payment: PaymentChoice
  paymentIsDefault: boolean
  setPayment: (payment: PaymentChoice | null) => void
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = 'abrodia-cart-v1'
const TRADE_IN_KEY = 'abrodia-trade-in-v1'
const PAYMENT_KEY = 'abrodia-payment-v1'
const uid = () => Math.random().toString(36).slice(2, 10)

export function CartProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  const [raw, setRaw] = useState<CartLine[]>([])
  const [ready, setReady] = useState(false)
  const [lastAdded, setLastAdded] = useState<LastAdded>(null)
  const [tradeIn, setTradeInState] = useState<TradeIn | null>(null)
  const [chosenPayment, setChosenPayment] = useState<PaymentChoice | null>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) setRaw(JSON.parse(saved))
      const savedTradeIn = window.localStorage.getItem(TRADE_IN_KEY)
      if (savedTradeIn) setTradeInState(JSON.parse(savedTradeIn))
      const savedPayment = window.localStorage.getItem(PAYMENT_KEY)
      if (savedPayment) setChosenPayment(JSON.parse(savedPayment))
    } catch {
      // Stockage indisponible (navigation privée stricte) : panier en mémoire
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(raw))
    } catch {
      // ignoré
    }
  }, [raw, ready])

  const byHandle = useMemo(() => new Map(products.map((product) => [product.handle, product])), [products])
  const defaultSku = useCallback((handle: string) => byHandle.get(handle)?.variants[0]?.sku ?? handle, [byHandle])

  const lines = useMemo<PricedLine[]>(() => {
    const result: PricedLine[] = []
    for (const line of raw) {
      const product = byHandle.get(line.handle)
      const variant = product?.variants.find((v) => v.sku === line.sku) ?? product?.variants[0]
      if (!product || !variant) continue
      let unitPrice = variant.price
      if (product.kind === 'phone' || product.kind === 'iot') {
        const plan = line.planHandle ? byHandle.get(line.planHandle) : null
        unitPrice = devicePrice(product, variant, plan)
      }
      if (product.kind === 'insurance' && line.insuresLineId) {
        const device = raw.find((l) => l.id === line.insuresLineId)
        const deviceVariant = device && byHandle.get(device.handle)?.variants.find((v) => v.sku === device.sku)
        if (deviceVariant) unitPrice = insurancePrice(product, deviceVariant)
      }
      result.push({ ...line, product, variant, unitPrice, listPrice: variant.price, monthly: isMonthly(product) })
    }
    return result
  }, [raw, byHandle])

  const totals = useMemo(() => {
    let today = 0
    let monthly = 0
    let savings = 0
    for (const line of lines) {
      if (line.monthly) monthly += line.unitPrice * line.quantity
      else today += line.unitPrice * line.quantity
      savings += (line.listPrice - line.unitPrice) * line.quantity * (line.monthly ? 0 : 1)
    }
    return { today, monthly, savings }
  }, [lines])

  const addItem = useCallback((handle: string, sku: string, quantity = 1) => {
    setRaw((current) => {
      const existing = current.find((line) => line.sku === sku && !line.groupId && !line.planHandle)
      const product = byHandle.get(handle)
      if (existing && product?.kind === 'accessory') {
        setLastAdded({ lineId: existing.id, handle })
        return current.map((line) => (line.id === existing.id ? { ...line, quantity: line.quantity + quantity } : line))
      }
      const id = uid()
      setLastAdded({ lineId: id, handle })
      return [...current, { id, handle, sku, quantity }]
    })
  }, [byHandle])

  const addPlan = useCallback((planHandle: string) => {
    const id = uid()
    setRaw((current) => [...current, { id, handle: planHandle, sku: defaultSku(planHandle), quantity: 1, groupId: uid() }])
    setLastAdded({ lineId: id, handle: planHandle })
  }, [defaultSku])

  const addBundle = useCallback<CartContextValue['addBundle']>(({ handle, sku, planHandle, existingPlanLineId, removePlanLineId, insuranceHandle, insuranceDeclined, accessories = [] }) => {
    const groupId = uid()
    const deviceId = uid()
    setRaw((current) => {
      const existingPlan = existingPlanLineId ? current.find((line) => line.id === existingPlanLineId) : undefined
      const next: CartLine[] = []
      if (planHandle) {
        // Le forfait déjà au panier garde sa ligne : il change de bloc, et de formule si besoin
        next.push({ id: existingPlan?.id ?? uid(), handle: planHandle, sku: defaultSku(planHandle), quantity: 1, groupId })
      } else if (existingPlan) {
        // Appareil seul, forfait gardé : le forfait rejoint son bloc, sans remise ni engagement
        next.push({ ...existingPlan, groupId })
      }
      next.push({ id: deviceId, handle, sku, quantity: 1, groupId, planHandle, insuranceDeclined })
      if (insuranceHandle) {
        next.push({ id: uid(), handle: insuranceHandle, sku: defaultSku(insuranceHandle), quantity: 1, groupId, insuresLineId: deviceId })
      }
      for (const accessory of accessories) next.push({ id: uid(), handle: accessory.handle, sku: accessory.sku, quantity: 1, groupId })
      // removePlanLineId : le client a renoncé au forfait choisi plus tôt, il quitte le panier
      const kept = current.filter((line) => line.id !== existingPlan?.id && line.id !== removePlanLineId)
      return [...kept, ...next]
    })
    setLastAdded({ lineId: deviceId, handle })
  }, [defaultSku])

  const addInsurance = useCallback((deviceLineId: string, insuranceHandle: string) => {
    setRaw((current) => {
      const device = current.find((line) => line.id === deviceLineId)
      if (!device) return current
      const withoutPrevious = current.filter((line) => line.insuresLineId !== deviceLineId)
      const groupId = device.groupId ?? uid()
      return withoutPrevious
        .map((line) => (line.id === deviceLineId ? { ...line, groupId } : line))
        .concat({ id: uid(), handle: insuranceHandle, sku: defaultSku(insuranceHandle), quantity: 1, groupId, insuresLineId: deviceLineId })
    })
  }, [defaultSku])

  const attachPlan = useCallback((deviceLineId: string, planHandle: string) => {
    setRaw((current) => {
      const device = current.find((line) => line.id === deviceLineId)
      if (!device) return current
      const groupId = device.groupId ?? uid()
      const planLine: CartLine = { id: uid(), handle: planHandle, sku: defaultSku(planHandle), quantity: 1, groupId }
      const result: CartLine[] = []
      for (const line of current) {
        if (line.id === deviceLineId) result.push(planLine, { ...line, groupId, planHandle, quantity: 1 })
        else result.push(line.insuresLineId === deviceLineId ? { ...line, groupId } : line)
      }
      return result
    })
  }, [defaultSku])

  const attachExistingPlan = useCallback((deviceLineId: string, planLineId: string) => {
    setRaw((current) => {
      const device = current.find((line) => line.id === deviceLineId)
      const planLine = current.find((line) => line.id === planLineId)
      if (!device || !planLine) return current
      const groupId = device.groupId ?? uid()
      const others = current.filter((line) => line.id !== planLineId)
      const result: CartLine[] = []
      for (const line of others) {
        if (line.id === deviceLineId) result.push({ ...planLine, groupId }, { ...line, groupId, planHandle: planLine.handle, quantity: 1 })
        else result.push(line.insuresLineId === deviceLineId ? { ...line, groupId } : line)
      }
      return result
    })
  }, [])

  const changePlan = useCallback((planLineId: string, planHandle: string) => {
    setRaw((current) => {
      const planLine = current.find((line) => line.id === planLineId)
      if (!planLine) return current
      return current.map((line) => {
        if (line.id === planLineId) return { ...line, handle: planHandle, sku: defaultSku(planHandle) }
        if (line.groupId && line.groupId === planLine.groupId && line.planHandle) return { ...line, planHandle }
        return line
      })
    })
  }, [defaultSku])

  const setQuantity = useCallback((lineId: string, quantity: number) => {
    setRaw((current) =>
      quantity <= 0
        ? current.filter((line) => line.id !== lineId)
        : current.map((line) => (line.id === lineId ? { ...line, quantity } : line)),
    )
  }, [])

  const removeLine = useCallback((lineId: string) => {
    setRaw((current) => {
      const target = current.find((line) => line.id === lineId)
      if (!target) return current
      const product = byHandle.get(target.handle)
      return current
        .filter((line) => line.id !== lineId && line.insuresLineId !== lineId)
        .map((line) => {
          // Retirer le forfait d'un pack fait perdre la remise sur l'appareil
          if (product?.kind === 'plan' && target.groupId && line.groupId === target.groupId && line.planHandle === target.handle) {
            return { ...line, planHandle: undefined }
          }
          return line
        })
    })
  }, [byHandle])

  const setTradeIn = useCallback((value: TradeIn | null) => {
    setTradeInState(value)
    try {
      if (value) window.localStorage.setItem(TRADE_IN_KEY, JSON.stringify(value))
      else window.localStorage.removeItem(TRADE_IN_KEY)
    } catch {
      // ignoré
    }
  }, [])

  const setPayment = useCallback((value: PaymentChoice | null) => {
    setChosenPayment(value)
    try {
      if (value) window.localStorage.setItem(PAYMENT_KEY, JSON.stringify(value))
      else window.localStorage.removeItem(PAYMENT_KEY)
    } catch {
      // ignoré
    }
  }, [])

  const clear = useCallback(() => {
    setRaw([])
    setTradeIn(null)
    setPayment(null)
  }, [setTradeIn, setPayment])

  const payment = useMemo(() => {
    const hasDevice = lines.some((line) => line.product.kind === 'phone' || line.product.kind === 'iot')
    const fallback = defaultPayment(totals.today, totals.monthly > 0, hasDevice)
    return chosenPayment ?? fallback
  }, [chosenPayment, lines, totals])
  const dismissLastAdded = useCallback(() => setLastAdded(null), [])

  const value: CartContextValue = {
    ready,
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    todayTotal: totals.today,
    monthlyTotal: totals.monthly,
    savings: totals.savings,
    lastAdded,
    dismissLastAdded,
    addItem,
    addPlan,
    addBundle,
    addInsurance,
    attachPlan,
    attachExistingPlan,
    changePlan,
    setQuantity,
    removeLine,
    clear,
    products,
    tradeIn,
    setTradeIn,
    payment,
    paymentIsDefault: !chosenPayment,
    setPayment,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

/**
 * Forfait du panier qui n'accompagne encore aucun appareil et qui convient à
 * celui-ci : il doit être rattaché à l'appareil plutôt que doublé.
 */
export function loosePlanFor(lines: PricedLine[], device: Product) {
  return lines.find(
    (line) =>
      line.product.kind === 'plan' &&
      canLinkPlan(device, line.product) &&
      !lines.some((other) => other.groupId && other.groupId === line.groupId && (other.product.kind === 'phone' || other.product.kind === 'iot')),
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart doit être utilisé dans CartProvider')
  return context
}
