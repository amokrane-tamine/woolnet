'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { devicePrice, insurancePrice, isMonthly } from './pricing'
import type { Product, Variant } from './types'

/**
 * Panier Woolnet, conservé dans le navigateur (localStorage).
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
  addBundle: (input: { handle: string; sku: string; planHandle?: string; insuranceHandle?: string }) => void
  addInsurance: (deviceLineId: string, insuranceHandle: string) => void
  attachPlan: (deviceLineId: string, planHandle: string) => void
  changePlan: (planLineId: string, planHandle: string) => void
  setQuantity: (lineId: string, quantity: number) => void
  removeLine: (lineId: string) => void
  clear: () => void
  products: Product[]
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = 'woolnet-cart-v1'
const uid = () => Math.random().toString(36).slice(2, 10)

export function CartProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  const [raw, setRaw] = useState<CartLine[]>([])
  const [ready, setReady] = useState(false)
  const [lastAdded, setLastAdded] = useState<LastAdded>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) setRaw(JSON.parse(saved))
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

  const addBundle = useCallback<CartContextValue['addBundle']>(({ handle, sku, planHandle, insuranceHandle }) => {
    const groupId = uid()
    const deviceId = uid()
    const next: CartLine[] = []
    if (planHandle) next.push({ id: uid(), handle: planHandle, sku: defaultSku(planHandle), quantity: 1, groupId })
    next.push({ id: deviceId, handle, sku, quantity: 1, groupId, planHandle })
    if (insuranceHandle) {
      next.push({ id: uid(), handle: insuranceHandle, sku: defaultSku(insuranceHandle), quantity: 1, groupId, insuresLineId: deviceId })
    }
    setRaw((current) => [...current, ...next])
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

  const clear = useCallback(() => setRaw([]), [])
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
    changePlan,
    setQuantity,
    removeLine,
    clear,
    products,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart doit être utilisé dans CartProvider')
  return context
}
