import type { Product } from '@/lib/types'

/**
 * Illustrations vectorielles des produits fictifs du catalogue.
 * Elles évitent d'utiliser des photos de vrais produits ou de marques.
 */

function shade(hex: string, amount: number) {
  const n = parseInt(hex.replace('#', ''), 16)
  const clamp = (v: number) => Math.max(0, Math.min(255, v))
  const r = clamp((n >> 16) + amount)
  const g = clamp(((n >> 8) & 0xff) + amount)
  const b = clamp((n & 0xff) + amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

const isLight = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return ((n >> 16) * 299 + ((n >> 8) & 0xff) * 587 + (n & 0xff) * 114) / 1000 > 170
}

function Phone({ color, flip = false }: { color: string; flip?: boolean }) {
  const edge = shade(color, -30)
  return (
    <g>
      <rect x="62" y={flip ? 40 : 18} width="76" height={flip ? 120 : 164} rx="16" fill={edge} />
      <rect x="65" y={flip ? 43 : 21} width="70" height={flip ? 114 : 158} rx="13" fill={color} />
      {flip && <rect x="65" y="98" width="70" height="3" fill={edge} />}
      <rect x="72" y={flip ? 50 : 28} width="30" height={flip ? 26 : 46} rx="9" fill={edge} />
      <circle cx="81" cy={flip ? 58 : 39} r="5.5" fill="#141414" />
      <circle cx="94" cy={flip ? 58 : 39} r="5.5" fill="#141414" />
      {!flip && <circle cx="81" cy="54" r="5.5" fill="#141414" />}
      <circle cx="81" cy={flip ? 58 : 39} r="2" fill="#999999" />
      <circle cx="94" cy={flip ? 58 : 39} r="2" fill="#999999" />
      <rect x="88" y={flip ? 140 : 160} width="24" height="3" rx="1.5" fill={isLight(color) ? '#14141433' : '#FFFFFF33'} />
    </g>
  )
}

function Watch({ color }: { color: string }) {
  return (
    <g>
      <rect x="78" y="14" width="44" height="172" rx="14" fill={color} />
      <rect x="66" y="62" width="68" height="76" rx="20" fill="#141414" />
      <rect x="72" y="68" width="56" height="64" rx="15" fill="#333333" />
      <path d="M86 108l8-14 7 9 6-6" fill="none" stroke="#FF7900" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="134" y="88" width="5" height="16" rx="2" fill="#141414" />
    </g>
  )
}

function Box({ color }: { color: string }) {
  return (
    <g>
      <rect x="68" y="34" width="64" height="146" rx="22" fill={shade(color, -14)} />
      <rect x="71" y="37" width="58" height="140" rx="19" fill={color} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x="84" y={56 + i * 9} width="32" height="3" rx="1.5" fill="#14141422" />
      ))}
      <circle cx="100" cy="150" r="4" fill="#17A02F" />
      <path d="M88 126a17 17 0 0 1 24 0M93 133a9 9 0 0 1 14 0" fill="none" stroke="#000000" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

function Band({ color }: { color: string }) {
  return (
    <g>
      <path d="M100 20c-30 0-44 40-44 80s14 80 44 80 44-40 44-80-14-80-44-80z" fill="none" stroke={color} strokeWidth="18" />
      <rect x="74" y="72" width="52" height="56" rx="14" fill="#141414" />
      <text x="100" y="106" textAnchor="middle" fontSize="16" fontWeight="700" fill="#FFD000" fontFamily="sans-serif">8 412</text>
    </g>
  )
}

function Case({ color }: { color: string }) {
  return (
    <g>
      <rect x="60" y="16" width="80" height="168" rx="18" fill={color} />
      <rect x="68" y="24" width="64" height="152" rx="12" fill="#F4F4F4" />
      <rect x="70" y="26" width="34" height="50" rx="10" fill={shade(color, -25)} />
      <circle cx="100" cy="118" r="22" fill="none" stroke={shade(color, -25)} strokeWidth="3" strokeDasharray="4 5" />
    </g>
  )
}

function Glass() {
  return (
    <g>
      <rect x="66" y="22" width="76" height="160" rx="16" fill="#CFE3EE" opacity="0.6" />
      <rect x="58" y="16" width="76" height="160" rx="16" fill="#E9F3F8" stroke="#9DC1D4" strokeWidth="2" />
      <path d="M72 40l20-14M74 64l40-30M80 92l46-34" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Charger({ magnetic = false }: { magnetic?: boolean }) {
  if (magnetic) {
    return (
      <g>
        <path d="M100 136v44" stroke="#E0E0E0" strokeWidth="8" strokeLinecap="round" />
        <circle cx="100" cy="96" r="48" fill="#FFFFFF" stroke="#E0E0E0" strokeWidth="3" />
        <circle cx="100" cy="96" r="30" fill="none" stroke="#FF7900" strokeWidth="4" />
        <path d="M96 80l-8 18h12l-6 16" fill="none" stroke="#000000" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    )
  }
  return (
    <g>
      <rect x="68" y="56" width="64" height="70" rx="14" fill="#FFFFFF" stroke="#E0E0E0" strokeWidth="3" />
      <rect x="82" y="34" width="8" height="24" rx="3" fill="#BBBBBB" />
      <rect x="110" y="34" width="8" height="24" rx="3" fill="#BBBBBB" />
      <rect x="92" y="108" width="16" height="7" rx="3" fill="#141414" />
      <path d="M100 126c0 30-30 22-30 50" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
      <path d="M100 126c0 30-30 22-30 50" fill="none" stroke="#E0E0E0" strokeWidth="2" strokeLinecap="round" />
      <text x="100" y="94" textAnchor="middle" fontSize="15" fontWeight="800" fill="#000000" fontFamily="sans-serif">45W</text>
    </g>
  )
}

function CarMount() {
  return (
    <g>
      <rect x="46" y="140" width="108" height="10" rx="5" fill="#BBBBBB" />
      <rect x="46" y="156" width="108" height="10" rx="5" fill="#BBBBBB" />
      <rect x="92" y="118" width="16" height="40" rx="4" fill="#2A2D34" />
      <circle cx="100" cy="84" r="44" fill="#2A2D34" />
      <circle cx="100" cy="84" r="28" fill="none" stroke="#FF7900" strokeWidth="4" />
    </g>
  )
}

function Buds({ color }: { color: string }) {
  return (
    <g>
      <rect x="56" y="98" width="88" height="70" rx="30" fill={color} stroke={shade(color, -22)} strokeWidth="3" />
      <path d="M58 124h84" stroke={shade(color, -22)} strokeWidth="3" />
      <circle cx="100" cy="146" r="4" fill="#17A02F" />
      <g fill={color} stroke={shade(color, -22)} strokeWidth="3">
        <ellipse cx="76" cy="62" rx="16" ry="18" />
        <rect x="70" y="66" width="12" height="34" rx="6" />
        <ellipse cx="124" cy="62" rx="16" ry="18" />
        <rect x="118" y="66" width="12" height="34" rx="6" />
      </g>
    </g>
  )
}

function Battery() {
  return (
    <g>
      <rect x="62" y="40" width="76" height="124" rx="16" fill="#2A2D34" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={82 + i * 12} cy="140" r="3.5" fill={i < 3 ? '#17A02F' : '#666666'} />
      ))}
      <path d="M104 72l-14 26h14l-6 22" fill="none" stroke="#FFD000" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

function Bracelet({ color }: { color: string }) {
  return (
    <g>
      <rect x="82" y="10" width="36" height="180" rx="16" fill={color} />
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d={`M88 ${22 + i * 14}l12 8 12-8`} fill="none" stroke={shade(color, -30)} strokeWidth="2.5" strokeLinecap="round" />
      ))}
    </g>
  )
}

function Sim({ label, highlight }: { label: string; highlight: string }) {
  return (
    <g>
      <path d="M58 30h62l26 26v114a10 10 0 0 1-10 10H58a10 10 0 0 1-10-10V40a10 10 0 0 1 10-10z" fill="#FFFFFF" stroke="#E0E0E0" strokeWidth="3" />
      <rect x="66" y="64" width="50" height="40" rx="6" fill={highlight} />
      <path d="M66 84h50M91 64v40" stroke="#14141433" strokeWidth="2" />
      <text x="96" y="148" textAnchor="middle" fontSize="22" fontWeight="800" fill="#141414" fontFamily="sans-serif">{label}</text>
    </g>
  )
}

function Shield() {
  return (
    <g>
      <path d="M100 22l58 20v50c0 42-26 70-58 84-32-14-58-42-58-84V42z" fill="#000000" />
      <path d="M100 38l42 14v40c0 32-19 54-42 66" fill="#333333" />
      <path d="M78 100l16 16 30-34" fill="none" stroke="#FFD000" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

function Pack() {
  return (
    <g>
      <rect x="40" y="52" width="76" height="120" rx="14" fill="#333333" />
      <rect x="68" y="36" width="76" height="120" rx="14" fill="#E0E0E0" stroke="#BBBBBB" strokeWidth="2" />
      <rect x="96" y="96" width="64" height="70" rx="12" fill="#FFFFFF" stroke="#BBBBBB" strokeWidth="3" />
      <rect x="40" y="150" width="58" height="30" fill="#FF7900" />
      <text x="69" y="171" textAnchor="middle" fontSize="16" fontWeight="700" fill="#000000" fontFamily="sans-serif">3 en 1</text>
    </g>
  )
}

export function ProductVisual({
  product,
  color,
  className = 'h-40 w-40',
}: {
  product: Product
  color?: string
  className?: string
}) {
  const tint = color ?? product.variants[0]?.colorHex ?? product.accent ?? '#CCCCCC'
  let art: React.ReactNode

  switch (product.kind) {
    case 'phone':
      art = <Phone color={tint} flip={product.handle.includes('flip')} />
      break
    case 'iot':
      art = product.handle.includes('watch') ? <Watch color={tint} /> : product.handle.includes('box') ? <Box color={tint} /> : <Band color={tint} />
      break
    case 'plan':
      art = <Sim label={product.network ?? '5G'} highlight={product.popular ? '#FF7900' : '#FFD000'} />
      break
    case 'insurance':
      art = <Shield />
      break
    default: {
      const h = product.handle
      if (h.startsWith('pack')) art = <Pack />
      else if (h.startsWith('coque') || h.startsWith('etui')) art = <Case color={tint} />
      else if (h.startsWith('verre')) art = <Glass />
      else if (h === 'chargeur-aimante') art = <Charger magnetic />
      else if (h.startsWith('chargeur')) art = <Charger />
      else if (h.startsWith('support')) art = <CarMount />
      else if (h === 'woolbuds') art = <Buds color={tint} />
      else if (h.startsWith('batterie')) art = <Battery />
      else if (h.startsWith('bracelet')) art = <Bracelet color={tint} />
      else art = <Case color={tint} />
    }
  }

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={product.title}>
      {art}
    </svg>
  )
}
