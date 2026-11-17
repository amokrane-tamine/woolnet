import Link from 'next/link'
import type { CatalogSource } from '@/lib/types'
import { LogoMark } from './Logo'

export function Footer({ source }: { source: CatalogSource }) {
  return (
    <footer className="mt-24 bg-encre text-white">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <LogoMark className="h-10 w-10" />
          <p className="mt-4 text-white/75">
            Woolnet est un opérateur fictif créé pour la formation aux métiers du e-commerce télécom. Aucune commande n’est réellement livrée.
          </p>
        </div>
        <div>
          <h2 className="text-lg">Boutique</h2>
          <ul className="mt-3 grid gap-2 text-white/80">
            <li><Link href="/forfaits" className="hover:text-white">Forfaits mobiles</Link></li>
            <li><Link href="/telephones" className="hover:text-white">Téléphones</Link></li>
            <li><Link href="/objets-connectes" className="hover:text-white">Objets connectés</Link></li>
            <li><Link href="/accessoires" className="hover:text-white">Accessoires</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-lg">Aide</h2>
          <ul className="mt-3 grid gap-2 text-white/80">
            <li><Link href="/aide" className="hover:text-white">Questions fréquentes</Link></li>
            <li><Link href="/assurances" className="hover:text-white">Woolnet Protect</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-lg">Coulisses</h2>
          <ul className="mt-3 grid gap-2 text-white/80">
            <li><a href="/admin" className="hover:text-white">Contenus (Payload)</a></li>
            <li>
              Catalogue : {source === 'medusa' ? 'Medusa' : 'démo intégrée'}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="wrap py-5 text-sm text-white/60">Site de démonstration. Marques et produits fictifs.</p>
      </div>
    </footer>
  )
}
