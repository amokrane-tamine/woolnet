'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { Logo } from './Logo'

const NAV = [
  { href: '/forfaits', label: 'Forfaits' },
  { href: '/telephones', label: 'Téléphones' },
  { href: '/objets-connectes', label: 'Objets connectés' },
  { href: '/accessoires', label: 'Accessoires' },
]

export function Header() {
  const { count, ready } = useCart()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-laine-deep bg-laine/90 backdrop-blur">
      <div className="wrap flex h-18 items-center gap-6 py-3">
        <Link href="/" aria-label="Woolnet, accueil" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Navigation principale" className="hidden flex-1 md:block">
          <ul className="flex gap-1">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-full px-4 py-2 font-bold transition-colors ${active ? 'bg-encre text-white' : 'hover:bg-laine-deep'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/panier" className="btn btn-ghost min-h-11 px-4" aria-label={`Panier, ${count} article${count > 1 ? 's' : ''}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path d="M5 7h14l-1.5 11a2 2 0 0 1-2 1.7h-7a2 2 0 0 1-2-1.7z M9 7a3 3 0 0 1 6 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <span>Panier</span>
            {ready && count > 0 && (
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-pelote px-1.5 text-sm text-encre">{count}</span>
            )}
          </Link>
          <button
            type="button"
            className="btn btn-ghost min-h-11 px-3 md:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen((v) => !v)}
          >
            Menu
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu-mobile" aria-label="Navigation mobile" className="wrap pb-4 md:hidden">
          <ul className="grid gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-bold hover:bg-laine-deep">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
