import './styles.css'
import type { Metadata } from 'next'
import { AddedDrawer } from '@/components/AddedDrawer'
import { Amplitude } from '@/components/Amplitude'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { CartProvider } from '@/lib/cart'
import { getCatalog } from '@/lib/catalog'
import { getLocale, getT } from '@/lib/locale'
import { LocaleProvider } from '@/lib/locale-client'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT()
  return {
    title: { default: t('Orange Abrodia, forfaits mobiles et téléphones', 'Orange Abrodia, mobile plans and phones'), template: '%s | Orange Abrodia' },
    description: t(
      'Site de démonstration Orange Abrodia (filiale fictive) : forfaits 5G, téléphones remisés avec forfait, objets connectés et accessoires compatibles.',
      'Orange Abrodia demo site (fictional affiliate): 5G plans, discounted phones with a plan, connected devices and compatible accessories.',
    ),
    // Site de formation : il ne doit pas apparaître dans les moteurs de recherche
    robots: { index: false, follow: false },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [catalog, locale, { t }] = await Promise.all([getCatalog(), getLocale(), getT()])
  return (
    <html lang={locale} data-bs-theme="light">
      <body>
        <a href="#contenu" className="visually-hidden-focusable btn btn-strong absolute left-4 top-4 z-50">
          {t('Aller au contenu', 'Skip to content')}
        </a>
        <LocaleProvider locale={locale}>
          <Amplitude />
          <CartProvider products={catalog.products}>
            <Header />
            <main id="contenu">{children}</main>
            <Footer source={catalog.source} />
            <AddedDrawer />
          </CartProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
