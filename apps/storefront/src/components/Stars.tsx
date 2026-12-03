'use client'

import { useT } from '@/lib/locale-client'

export function Stars({ rating, reviews }: { rating?: number; reviews?: number }) {
  const { t, num } = useT()
  if (!rating) return null
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.875rem] text-muted">
      <svg viewBox="0 0 20 20" width="16" height="16" className="inline-block text-ink" aria-hidden="true">
        <path fill="currentColor" d="M10 1.5l2.6 5.5 6 .7-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L1.4 7.7l6-.7z" />
      </svg>
      <span>
        <strong className="text-ink">{num(rating)}</strong>
        <span className="visually-hidden">{t(' sur 5', ' out of 5')}</span>
        {reviews ? ` (${num(reviews)} ${t('avis', 'reviews')})` : ''}
      </span>
    </span>
  )
}
