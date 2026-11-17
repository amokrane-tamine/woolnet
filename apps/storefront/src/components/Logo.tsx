/** Logo Woolnet : une pelote dont les brins dessinent des ondes de signal */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="22" cy="24" r="17" fill="#FF4F9A" />
      <g fill="none" stroke="#17153D" strokeWidth="2.6" strokeLinecap="round">
        <path d="M10 15c7 2 13 8 15 19" />
        <path d="M8 24c7-1 15 3 19 11" />
        <path d="M15 9c6 5 9 13 8 25" />
        <path d="M33 13c-5 2-10 9-11 20" />
      </g>
      <path d="M37 31c3 1 5 4 4 7s-4 4-7 3" fill="none" stroke="#17153D" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-[1.6rem] font-extrabold tracking-tight" style={{ fontVariationSettings: "'wdth' 85" }}>
        woolnet
      </span>
    </span>
  )
}
