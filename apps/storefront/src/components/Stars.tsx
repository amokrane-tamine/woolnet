export function Stars({ rating, reviews, light = false }: { rating?: number; reviews?: number; light?: boolean }) {
  if (!rating) return null
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${light ? 'text-white/80' : 'text-encre-soft'}`}>
      <svg viewBox="0 0 20 20" className="h-4 w-4 text-citron" aria-hidden="true">
        <path fill="currentColor" d="M10 1.5l2.6 5.5 6 .7-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L1.4 7.7l6-.7z" />
      </svg>
      <span>
        <strong className={light ? 'text-white' : 'text-encre'}>{rating.toLocaleString('fr-FR')}</strong>
        {reviews ? ` (${reviews.toLocaleString('fr-FR')} avis)` : ''}
      </span>
    </span>
  )
}
