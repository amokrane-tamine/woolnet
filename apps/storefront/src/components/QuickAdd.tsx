'use client'

import { useCart } from '@/lib/cart'

export function QuickAdd({ handle, sku, label = 'Ajouter au panier', className = 'btn btn-primary' }: { handle: string; sku: string; label?: string; className?: string }) {
  const { addItem } = useCart()
  return (
    <button type="button" className={className} onClick={() => addItem(handle, sku)}>
      {label}
    </button>
  )
}
