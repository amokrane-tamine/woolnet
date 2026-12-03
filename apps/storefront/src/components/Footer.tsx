import Link from 'next/link'
import type { CatalogSource } from '@/lib/types'
import { LogoMark } from './Logo'

export function Footer({ source }: { source: CatalogSource }) {
  return (
    <footer className="mt-24 bg-page text-ink" data-bs-theme="dark">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <LogoMark size={50} />
          <p className="mt-4 text-muted">
            Orange Abrodia est une filiale fictive, créée pour la formation aux métiers du e-commerce télécom. Aucune commande n’est réellement livrée.
          </p>
        </div>
        <div>
          <h2 className="h5 mb-3">Boutique</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            <li><Link href="/forfaits" className="link link-small">Forfaits mobiles</Link></li>
            <li><Link href="/telephones" className="link link-small">Téléphones</Link></li>
            <li><Link href="/objets-connectes" className="link link-small">Objets connectés</Link></li>
            <li><Link href="/accessoires" className="link link-small">Accessoires</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="h5 mb-3">Aide</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            <li><Link href="/aide" className="link link-small">Questions fréquentes</Link></li>
            <li><Link href="/assurances" className="link link-small">Assurance mobile</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="h5 mb-3">Coulisses</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            <li><a href="/admin" className="link link-small">Contenus (Payload)</a></li>
            <li className="text-muted">Catalogue : {source === 'medusa' ? 'Medusa' : 'démo intégrée'}</li>
          </ul>
        </div>
      </div>
      <div className="border-t-1 border-line-muted">
        <p className="wrap my-0 py-5 text-[0.875rem] text-muted">
          Site de démonstration au design Orange (OUDS Web 1.6). Marques, produits et prix fictifs.
        </p>
      </div>
    </footer>
  )
}
