import Link from 'next/link'
import type { Banner as BannerType } from '@/lib/content'

/**
 * Bandeau éditorial (Payload). Les tons historiques gardent leur valeur en
 * base mais suivent la charte Orange : orange avec texte noir, noir avec
 * texte blanc, beige chaud avec texte noir.
 */
const TONES = {
  pelote: { box: 'brand-block', theme: 'light' as const, button: 'btn btn-strong btn-on-colored-bg' },
  myrtille: { box: 'bg-page text-ink', theme: 'dark' as const, button: 'btn btn-strong btn-on-colored-bg' },
  citron: { box: 'bg-warm text-ink', theme: 'light' as const, button: 'btn btn-strong' },
}

export function Banner({ banner }: { banner?: BannerType }) {
  if (!banner) return null
  const tone = TONES[banner.tone ?? 'pelote']
  return (
    <aside className={`flex flex-col gap-4 px-6 py-7 md:flex-row md:items-center md:justify-between md:px-10 ${tone.box}`} data-bs-theme={tone.theme}>
      <div>
        <p className="h3 mb-1">{banner.title}</p>
        {banner.text && <p className="mb-0 max-w-2xl">{banner.text}</p>}
      </div>
      {banner.ctaHref && banner.ctaLabel && (
        <Link href={banner.ctaHref} className={`${tone.button} shrink-0`}>
          {banner.ctaLabel}
        </Link>
      )}
    </aside>
  )
}
