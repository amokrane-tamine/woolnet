'use client'

import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'

export function QuickAdd({ handle, sku, label, className = 'btn btn-strong' }: { handle: string; sku: string; label?: string; className?: string }) {
  const { addItem } = useCart()
  const { t } = useT()
  return (
    <button type="button" className={className} onClick={() => addItem(handle, sku)}>
      {label ?? t('Ajouter au panier', 'Add to basket')}
    </button>
  )
}
