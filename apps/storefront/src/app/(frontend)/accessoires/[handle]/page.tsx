import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AccessoryBuyBox } from '@/components/AccessoryBuyBox'
import { Breadcrumb } from '@/components/Breadcrumb'
import { ProductCard } from '@/components/ProductCard'
import { ProductVisual } from '@/components/ProductVisual'
import { Specs } from '@/components/Specs'
import { Stars } from '@/components/Stars'
import { getProduct, getProducts } from '@/lib/catalog'
import { compatibleAccessories, isCompatible, packListPrice } from '@/lib/crosssell'
import { formatPrice, productUrl } from '@/lib/format'

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const product = await getProduct((await params).handle)
  return { title: product?.title ?? 'Accessoire', description: product?.tagline }
}

export default async function AccessoryPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const product = await getProduct(handle)
  if (!product || product.kind !== 'accessory') notFound()

  const all = await getProducts()
  const devices = all.filter((p) => (p.kind === 'phone' || p.kind === 'iot') && isCompatible(product, p))
  const universal = product.compatibleWith?.includes('*')
  const related = compatibleAccessories(all, devices.slice(0, 2), [product.handle, ...(product.bundle ?? [])]).slice(0, 4)
  const contents = (product.bundle ?? []).map((h) => all.find((p) => p.handle === h)).filter(Boolean) as typeof all

  return (
    <div className="wrap">
      <div className="py-6">
        <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { href: '/accessoires', label: 'Accessoires' }, { label: product.title }]} />
      </div>
      <div className="grid gap-10 lg:grid-cols-[1fr_28rem]">
        <div className="grid aspect-square place-items-center bg-page-2">
          <ProductVisual product={product} className="h-3/4 w-3/4" />
        </div>
        <div>
          {product.accessoryType && <p className="mb-1 font-bold text-muted">{product.accessoryType === 'Pack' ? 'Pack essentiel' : product.accessoryType}</p>}
          <h1 className="h1 mb-2">{product.title}</h1>
          <p className="lead mb-2 text-muted">{product.tagline}</p>
          <Stars rating={product.rating} reviews={product.reviews} />

          <section className="mt-6 bg-positive-bg p-4" aria-labelledby="compat">
            <h2 id="compat" className="h5 mb-2">
              {universal ? 'Compatible avec tous les appareils Bluetooth' : 'Compatible avec'}
            </h2>
            {!universal && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {devices.map((device) => (
                  <li key={device.handle}>
                    <Link href={productUrl(device)} className="link link-small">
                      {device.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {contents.length > 0 && (
            <section className="mt-6" aria-labelledby="contenu-pack">
              <h2 id="contenu-pack" className="h5 mb-2">Dans le pack</h2>
              <ul className="m-0 grid list-none gap-2 p-0">
                {contents.map((item) => (
                  <li key={item.handle} className="flex items-center gap-3">
                    <ProductVisual product={item} className="h-10 w-10 flex-none" />
                    <span className="flex-1">{item.title}</span>
                    <span className="text-muted line-through">{formatPrice(item.price)}</span>
                  </li>
                ))}
              </ul>
              <p className="mb-0 mt-2 font-bold text-positive">Vous économisez {formatPrice(packListPrice(all, product) - product.price)}</p>
            </section>
          )}
          <AccessoryBuyBox product={product} />
          <p className="mt-6 text-muted">{product.description}</p>
          <div className="mt-8"><Specs specs={product.specs} title="Détails" /></div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20" aria-labelledby="related-title">
          <h2 id="related-title" className="h2">Pour le même appareil</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((accessory) => (
              <ProductCard key={accessory.handle} product={accessory} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
