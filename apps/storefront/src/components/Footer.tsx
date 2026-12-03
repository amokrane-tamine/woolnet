import Link from 'next/link'
import { getT } from '@/lib/locale'
import type { CatalogSource } from '@/lib/types'
import { LogoMark } from './Logo'

export async function Footer({ source }: { source: CatalogSource }) {
  const { t } = await getT()
  return (
    <footer className="mt-24 bg-page text-ink" data-bs-theme="dark">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <LogoMark size={50} />
          <p className="mt-4 text-muted">
            {t(
              'Orange Abrodia est une filiale fictive, créée pour la formation aux métiers du e-commerce télécom. Aucune commande n’est réellement livrée.',
              'Orange Abrodia is a fictional affiliate, created for telecom e-commerce training. No order is actually delivered.',
            )}
          </p>
        </div>
        <div>
          <h2 className="h5 mb-3">{t('Boutique', 'Shop')}</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            <li><Link href="/forfaits" className="link link-small">{t('Forfaits mobiles', 'Mobile plans')}</Link></li>
            <li><Link href="/telephones" className="link link-small">{t('Téléphones', 'Phones')}</Link></li>
            <li><Link href="/objets-connectes" className="link link-small">{t('Objets connectés', 'Connected devices')}</Link></li>
            <li><Link href="/accessoires" className="link link-small">{t('Accessoires', 'Accessories')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="h5 mb-3">{t('Aide', 'Help')}</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            <li><Link href="/aide" className="link link-small">{t('Questions fréquentes', 'FAQ')}</Link></li>
            <li><Link href="/assurances" className="link link-small">{t('Assurance mobile', 'Mobile insurance')}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="h5 mb-3">{t('Coulisses', 'Behind the scenes')}</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            <li><a href="/admin" className="link link-small">{t('Contenus (Payload)', 'Content (Payload)')}</a></li>
            <li className="text-muted">{t('Catalogue : ', 'Catalogue: ')}{source === 'medusa' ? 'Medusa' : t('démo intégrée', 'built-in demo')}</li>
          </ul>
        </div>
      </div>
      <div className="border-t-1 border-line-muted">
        <p className="wrap my-0 py-5 text-[0.875rem] text-muted">
          {t('Site de démonstration au design Orange (OUDS Web 1.6). Marques, produits et prix fictifs.', 'Demo site with the Orange design (OUDS Web 1.6). Fictional brands, products and prices.')}
        </p>
      </div>
    </footer>
  )
}
