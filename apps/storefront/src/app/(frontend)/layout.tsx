import '@fontsource-variable/bricolage-grotesque/wdth.css'
import '@fontsource-variable/atkinson-hyperlegible-next'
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
  title: { default: 'Woolnet, forfaits mobiles et téléphones', template: '%s | Woolnet' },
  description: 'Forfaits 5G sans engagement, téléphones remisés avec forfait, objets connectés et accessoires compatibles.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog()
  return (
    <html lang="fr">
      <body>
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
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
