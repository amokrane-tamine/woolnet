import { splitPrice } from '@/lib/format'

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
  const { euros, cents: rest } = splitPrice(cents)
  const sizes = { sm: 'text-[1.5rem]', md: 'text-[2rem]', lg: 'text-[2.5rem]', xl: 'text-[3rem] md:text-[3.5rem]' }
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className={`price ${sizes[size]}`}>
        {euros}
        <span className="align-top text-[0.5em]">{rest}&nbsp;€</span>
      </span>
      {monthly && <span className="text-[0.875rem] font-bold">/mois</span>}
      {strike && strike > cents ? (
        <span className="text-[0.875rem] text-muted line-through">
          <span className="visually-hidden">au lieu de </span>
          {splitPrice(strike).euros}
          {splitPrice(strike).cents} €
        </span>
      ) : null}
    </span>
  )
}
