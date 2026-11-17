/**
 * Motif jersey : des mailles en V, comme un tricot vu de près.
 * C'est l'élément signature de la marque ; on ne l'utilise qu'à deux endroits
 * (bandeau d'accueil et confirmation de commande).
 */
export function KnitPattern({
  id,
  stitch = '#FF4F9A',
  shade = '#E83F88',
  background = '#FF62A6',
  className = '',
}: {
  id: string
  stitch?: string
  shade?: string
  background?: string
  className?: string
}) {
  return (
    <svg className={className} aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id={id} width="28" height="22" patternUnits="userSpaceOnUse">
          <rect width="28" height="22" fill={background} />
          <path d="M2 1c3 0 9 7 11 19-6-1-11-10-11-19z" fill={stitch} />
          <path d="M26 1c-3 0-9 7-11 19 6-1 11-10 11-19z" fill={stitch} />
          <path d="M13 20c-1-5-4-11-8-15" fill="none" stroke={shade} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M15 20c1-5 4-11 8-15" fill="none" stroke={shade} strokeWidth="1.4" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
