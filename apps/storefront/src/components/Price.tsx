'use client'

import { useT } from '@/lib/locale-client'

/** Prix : euros en gras, centimes et période en petit (règle OUDS : prix en noir, jamais en orange) */
export function Price({
  cents,
  monthly = false,
  size = 'md',
  strike,
  className = '',
}: {
  cents: number
  monthly?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  strike?: number
  className?: string
}) {
  const { locale, t, fp, perMonth } = useT()
  const euros = new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-IE').format(Math.floor(cents / 100))
  const rest = cents % 100 ? String(cents % 100).padStart(2, '0') : ''
  const sizes = { sm: 'text-[1.5rem]', md: 'text-[2rem]', lg: 'text-[2.5rem]', xl: 'text-[3rem] md:text-[3.5rem]' }
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className={`price ${sizes[size]}`}>
        {locale === 'fr' ? (
          <>
            {euros}
            <span className="align-top text-[0.5em]">{rest ? `,${rest}` : ''}&nbsp;€</span>
          </>
        ) : (
          <>
            <span className="align-top text-[0.5em]">€</span>
            {euros}
            {rest && <span className="align-top text-[0.5em]">.{rest}</span>}
          </>
        )}
      </span>
      {monthly && <span className="text-[0.875rem] font-bold">{perMonth}</span>}
      {strike && strike > cents ? (
        <span className="text-[0.875rem] text-muted line-through">
          <span className="visually-hidden">{t('au lieu de ', 'instead of ')}</span>
          {fp(strike)}
        </span>
      ) : null}
    </span>
  )
}
