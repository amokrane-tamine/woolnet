import Link from 'next/link'
import type { Banner as BannerType } from '@/lib/content'

const TONES = {
  pelote: 'bg-pelote text-encre',
  myrtille: 'bg-myrtille text-white',
  citron: 'bg-citron text-encre',
}

export function Banner({ banner }: { banner?: BannerType }) {
  if (!banner) return null
  const tone = TONES[banner.tone ?? 'pelote']
  return (
    <aside className={`flex flex-col gap-4 rounded-3xl px-6 py-6 md:flex-row md:items-center md:justify-between md:px-8 ${tone}`}>
      <div>
        <p className="font-display text-2xl font-extrabold md:text-3xl">{banner.title}</p>
        {banner.text && <p className="mt-1 max-w-2xl opacity-85">{banner.text}</p>}
      </div>
      {banner.ctaHref && banner.ctaLabel && (
        <Link href={banner.ctaHref} className="btn shrink-0 bg-encre text-white hover:bg-black">
          {banner.ctaLabel}
        </Link>
      )}
    </aside>
  )
}
