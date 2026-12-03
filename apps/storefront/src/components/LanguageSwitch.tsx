'use client'

import { useRouter } from 'next/navigation'
import { LOCALE_COOKIE, type Locale } from '@/lib/i18n'
import { useT } from '@/lib/locale-client'

/** Sélecteur de langue de la barre supérieure (EN / FR), mémorisé un an */
export function LanguageSwitch() {
  const { locale } = useT()
  const router = useRouter()
  const choose = (next: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    router.refresh()
  }
  return (
    <ul className="m-0 flex list-none gap-3 p-0" aria-label="Language / Langue">
      {(['en', 'fr'] as const).map((value) => (
        <li key={value}>
          <button
            type="button"
            lang={value}
            onClick={() => choose(value)}
            aria-current={locale === value ? 'true' : undefined}
            className={`border-0 bg-transparent p-1 text-[0.875rem] uppercase text-ink ${locale === value ? 'font-bold underline underline-offset-4' : 'text-muted'}`}
          >
            {value}
            <span className="visually-hidden">{value === 'en' ? ' English' : ' Français'}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
