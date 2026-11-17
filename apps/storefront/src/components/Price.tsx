import { splitPrice } from '@/lib/format'

/** Prix typographique : euros en grand, centimes et période en petit */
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
  const { euros, cents: rest } = splitPrice(cents)
  const sizes = { sm: 'text-2xl', md: 'text-4xl', lg: 'text-5xl', xl: 'text-6xl md:text-7xl' }
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      <span className={`font-display font-extrabold leading-none tracking-tight ${sizes[size]}`}>
        {euros}
        <span className="text-[0.5em] align-top">{rest}&nbsp;€</span>
      </span>
      {monthly && <span className="text-sm font-bold opacity-75">/mois</span>}
      {strike && strike > cents ? (
        <span className="text-sm line-through opacity-60">{splitPrice(strike).euros}{splitPrice(strike).cents} €</span>
      ) : null}
    </span>
  )
}
