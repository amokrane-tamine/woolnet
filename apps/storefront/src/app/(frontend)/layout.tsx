import './styles.css'
import type { Metadata } from 'next'
import { AddedDrawer } from '@/components/AddedDrawer'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { CartProvider } from '@/lib/cart'
import { getCatalog } from '@/lib/catalog'

/** Le catalogue Medusa est relu au plus toutes les 60 secondes */
export const revalidate = 60

export const metadata: Metadata = {
  title: { default: 'Orange Abrodia, forfaits mobiles et téléphones', template: '%s | Orange Abrodia' },
  description:
    'Site de démonstration Orange Abrodia (filiale fictive) : forfaits 5G, téléphones remisés avec forfait, objets connectés et accessoires compatibles.',
  // Site de formation : il ne doit pas apparaître dans les moteurs de recherche
  robots: { index: false, follow: false },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog()
  return (
    <html lang="fr" data-bs-theme="light">
      <body>
        <a href="#contenu" className="visually-hidden-focusable btn btn-strong absolute left-4 top-4 z-50">
          Aller au contenu
        </a>
        <CartProvider products={catalog.products}>
          <Header />
          <main id="contenu">{children}</main>
          <Footer source={catalog.source} />
          <AddedDrawer />
        </CartProvider>
      </body>
    </html>
  )
}
