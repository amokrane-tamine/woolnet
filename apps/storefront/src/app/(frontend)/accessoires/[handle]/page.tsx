import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AccessoryBuyBox } from '@/components/AccessoryBuyBox'
import { Breadcrumb } from '@/components/Breadcrumb'
import { ProductCard } from '@/components/ProductCard'
import { ProductVisual } from '@/components/ProductVisual'
import { Specs } from '@/components/Specs'
import { Stars } from '@/components/Stars'
import { getProduct, getProducts } from '@/lib/catalog'
import { compatibleAccessories, isCompatible } from '@/lib/crosssell'
import { productUrl } from '@/lib/format'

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
  const related = compatibleAccessories(all, devices.slice(0, 2), [product.handle]).slice(0, 4)

  return (
    <div className="wrap">
      <div className="py-6">
        <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { href: '/accessoires', label: 'Accessoires' }, { label: product.title }]} />
      </div>
      <div className="grid gap-10 lg:grid-cols-[1fr_28rem]">
        <div className="grid aspect-square place-items-center rounded-[2rem] bg-white">
          <ProductVisual product={product} className="h-3/4 w-3/4" />
        </div>
        <div>
          {product.accessoryType && <p className="font-bold text-encre-soft">{product.accessoryType}</p>}
          <h1 className="text-4xl font-extrabold md:text-5xl">{product.title}</h1>
          <p className="mt-2 text-lg text-encre-soft">{product.tagline}</p>
          <div className="mt-3"><Stars rating={product.rating} reviews={product.reviews} /></div>

          <section className="mt-6 rounded-2xl bg-sauge-50 p-4" aria-labelledby="compat">
            <h2 id="compat" className="text-lg text-sauge">
              {universal ? 'Compatible avec tous les appareils Bluetooth' : 'Compatible avec'}
            </h2>
            {!universal && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {devices.map((device) => (
                  <li key={device.handle}>
                    <Link href={productUrl(device)} className="inline-block rounded-full bg-white px-3 py-1 text-sm font-bold hover:underline">
                      {device.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <AccessoryBuyBox product={product} />
          <p className="mt-6 text-encre-soft">{product.description}</p>
          <div className="mt-8"><Specs specs={product.specs} title="Détails" /></div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20" aria-labelledby="related-title">
          <h2 id="related-title" className="text-4xl">Souvent achetés ensemble</h2>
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
