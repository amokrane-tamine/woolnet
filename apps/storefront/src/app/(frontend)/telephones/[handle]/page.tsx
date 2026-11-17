import { notFound } from 'next/navigation'
import { Breadcrumb } from '@/components/Breadcrumb'
import { DeviceConfigurator } from '@/components/DeviceConfigurator'
import { ProductCard } from '@/components/ProductCard'
import { Specs } from '@/components/Specs'
import { getProduct, getProducts } from '@/lib/catalog'
import { compatibleAccessories } from '@/lib/crosssell'

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const product = await getProduct((await params).handle)
  return { title: product?.title ?? 'Téléphone', description: product?.tagline }
}

export default async function PhonePage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ forfait?: string }>
}) {
  const [{ handle }, { forfait }] = await Promise.all([params, searchParams])
  const product = await getProduct(handle)
  if (!product || product.kind !== 'phone') notFound()

  const all = await getProducts()
  const plans = all.filter((p) => p.kind === 'plan')
  const insurances = all.filter((p) => p.kind === 'insurance')
  const accessories = compatibleAccessories(all, [product]).slice(0, 4)

  return (
    <div className="wrap">
      <div className="py-6">
        <Breadcrumb items={[{ href: '/', label: 'Accueil' }, { href: '/telephones', label: 'Téléphones' }, { label: product.title }]} />
      </div>
      <DeviceConfigurator product={product} plans={plans} insurances={insurances} initialPlan={forfait} />

      <div className="mt-20 grid gap-16 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="about-title">
          <h2 id="about-title" className="text-3xl">En bref</h2>
          <p className="mt-4 text-lg text-encre-soft">{product.description}</p>
        </section>
        <Specs specs={product.specs} />
      </div>

      {accessories.length > 0 && (
        <section className="mt-20" aria-labelledby="compat-title">
          <h2 id="compat-title" className="text-4xl">Compatibles avec le {product.title}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {accessories.map((accessory) => (
              <ProductCard key={accessory.handle} product={accessory} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
