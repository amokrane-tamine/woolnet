/**
 * Logo Orange officiel (fichier du paquet @ouds/web-orange, © Orange SA),
 * servi tel quel depuis /public. Sous 50px, il bascule de lui-même sur le
 * petit logo (trait blanc). Ne jamais le redessiner ni le recolorer.
 */
export function LogoMark({ size = 50, className = '' }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/orange-logo.svg" width={size} height={size} alt="" className={className} />
}

/** Logo suivi du nom du pays, comme dans le header OUDS (logo puis titre) */
export function Logo() {
  return (
    <span className="flex items-end gap-3">
      <LogoMark />
      <span className="mb-[-0.2rem] text-[1.75rem] font-bold leading-none tracking-[-0.02em]">Abrodia</span>
    </span>
  )
}
