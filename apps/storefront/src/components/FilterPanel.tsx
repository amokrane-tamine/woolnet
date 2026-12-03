'use client'

import { useState } from 'react'

/** Panneau de filtres : toujours visible à gauche sur ordinateur, repliable sur mobile */
export function FilterPanel({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <aside aria-label="Filtres" className="lg:sticky lg:top-36 lg:self-start">
      <button
        type="button"
        className="btn btn-default w-full lg:hidden"
        aria-expanded={open}
        aria-controls="filtres"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Masquer les filtres' : `Filtres${activeCount ? ` (${activeCount})` : ''}`}
      </button>
      <div id="filtres" className={`card-o mt-3 p-5 lg:mt-0 lg:block ${open ? 'block' : 'hidden'}`}>
        {children}
      </div>
    </aside>
  )
}
