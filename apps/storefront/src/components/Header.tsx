'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useCart } from '@/lib/cart'
import { useT } from '@/lib/locale-client'
import { LanguageSwitch } from './LanguageSwitch'
import { Logo } from './Logo'


/**
 * Header Orange (modèle OUDS Web) : barre supérieure d'univers, logo suivi du
 * nom du pays, navigation principale en gras, panier avec compteur.
 * La rubrique active est soulignée en orange et reste écrite en noir :
 * un texte orange de 16px ne serait pas assez contrasté sur blanc.
 */
export function Header() {
  const { count, ready } = useCart()
  const { t } = useT()
  const NAV = [
    { href: '/forfaits', label: t('Forfaits', 'Plans') },
    { href: '/telephones', label: t('Téléphones', 'Phones') },
    { href: '/objets-connectes', label: t('Objets connectés', 'Connected devices') },
    { href: '/accessoires', label: t('Accessoires', 'Accessories') },
    { href: '/assurances', label: t('Assurance mobile', 'Mobile insurance') },
  ]
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 bg-page shadow-[0_1px_0_var(--bs-color-border-muted)]">
      <div className="bg-page text-ink" data-bs-theme="dark">
        <div className="wrap flex min-h-9 items-center justify-between gap-4 text-[0.875rem]">
          <nav aria-label={t('Univers', 'Segments')}>
            <ul className="m-0 flex list-none gap-5 p-0">
              <li>
                <a href="/" aria-current="true" className="font-bold text-ink no-underline">{t('Particuliers', 'Personal')}</a>
              </li>
              <li>
                <span className="text-muted">{t('Entreprises', 'Business')}</span>
              </li>
            </ul>
          </nav>
          <p className="m-0 hidden text-muted sm:block">
            {t('Site de démonstration : Orange Abrodia est une filiale fictive, aucune commande n’est réelle.', 'Demo site: Orange Abrodia is a fictional affiliate, no order is real.')}
          </p>
          <LanguageSwitch />
        </div>
      </div>

      <div className="wrap flex min-h-[4.75rem] items-end gap-8 pb-3 pt-3">
        <Link href="/" aria-label={t('Orange Abrodia, retour à l’accueil', 'Orange Abrodia, back to home')} className="shrink-0 text-ink no-underline">
          <Logo />
        </Link>

        <nav aria-label={t('Navigation principale', 'Main navigation')} className="hidden flex-1 lg:block">
          <ul className="m-0 flex list-none gap-6 p-0">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`block border-b-4 pb-1 font-bold text-ink no-underline hover:border-line-strong ${active ? 'border-brand' : 'border-transparent'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/panier"
            className="relative flex min-h-12 min-w-12 items-center justify-center gap-2 px-2 font-bold text-ink no-underline hover:bg-surface-2"
            aria-label={t(`Panier, ${count} article${count > 1 ? 's' : ''}`, `Basket, ${count} item${count > 1 ? 's' : ''}`)}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor">
              <path d="M7 6V5a5 5 0 0 1 10 0v1h3.5l-1.4 14.2A2 2 0 0 1 17.1 22H6.9a2 2 0 0 1-2-1.8L3.5 6zm2 0h6V5a3 3 0 0 0-6 0zm-3.3 2 1.2 12h10.2l1.2-12z" />
            </svg>
            <span className="hidden sm:inline">{t('Panier', 'Basket')}</span>
            {ready && count > 0 && (
              <span className="badge badge-count absolute right-0 top-0 sm:static" aria-hidden="true">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="btn btn-default btn-small lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen((v) => !v)}
          >
            {t('Menu', 'Menu')}
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu-mobile" aria-label={t('Navigation mobile', 'Mobile navigation')} className="wrap pb-4 lg:hidden">
          <ul className="m-0 grid list-none p-0">
            {NAV.map((item) => (
              <li key={item.href} className="border-t-1 border-line-muted">
                <Link href={item.href} onClick={() => setOpen(false)} className="block py-3 font-bold text-ink no-underline">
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
