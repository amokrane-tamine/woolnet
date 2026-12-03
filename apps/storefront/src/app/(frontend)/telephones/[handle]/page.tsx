import { notFound } from 'next/navigation'
import { Breadcrumb } from '@/components/Breadcrumb'
import { ProductFaq } from '@/components/Faq'
import { DeviceConfigurator } from '@/components/DeviceConfigurator'
import { ProductCard } from '@/components/ProductCard'
import { Specs } from '@/components/Specs'
import { getProduct, getProducts } from '@/lib/catalog'
import { pairedConnectedObjects } from '@/lib/crosssell'
import { productFaq } from '@/lib/faq'
import { getT } from '@/lib/locale'
import { devicePrice } from '@/lib/pricing'

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const [product, { t }] = await Promise.all([getProduct((await params).handle), getT()])
  return { title: product?.title ?? t('Téléphone', 'Phone'), description: product?.tagline }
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

  const [all, T] = await Promise.all([getProducts(), getT()])
  const { t } = T
  const plans = all.filter((p) => p.kind === 'plan')
  const insurances = all.filter((p) => p.kind === 'insurance')
  const objects = pairedConnectedObjects(all, product)

  return (
    <div className="wrap">
      <div className="py-6">
        <Breadcrumb label={t('Fil d’Ariane', 'Breadcrumb')} items={[{ href: '/', label: t('Accueil', 'Home') }, { href: '/telephones', label: t('Téléphones', 'Phones') }, { label: product.title }]} />
      </div>
      <DeviceConfigurator product={product} plans={plans} insurances={insurances} products={all} initialPlan={forfait} />

      <div className="mt-20 grid gap-16 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="about-title">
          <h2 id="about-title" className="h3">{t('En bref', 'In short')}</h2>
          <p className="lead text-muted">{product.description}</p>
        </section>
        <Specs title={t('Caractéristiques', 'Specifications')} specs={product.specs} />
      </div>

      {objects.length > 0 && (
        <section className="mt-20" aria-labelledby="objets-title">
          <h2 id="objets-title" className="h2">{t(`Va bien avec votre ${product.title}`, `Goes well with your ${product.title}`)}</h2>
          <p className="text-muted">{t('Une montre ou un bracelet assortis, payables en plusieurs fois ou remisés avec leur option.', 'A matching watch or band, payable in instalments or discounted with its option.')}</p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {objects.map((item) => {
              const plan = plans.find((p) => item.compatiblePlans?.includes(p.handle))
              return <ProductCard key={item.handle} product={item} bestWithPlan={plan ? devicePrice(item, item.variants[0], plan) : undefined} />
            })}
          </div>
        </section>
      )}

      <ProductFaq title={t(`Questions sur le ${product.title}`, `Questions about the ${product.title}`)} items={productFaq(product, all, T)} />
    </div>
  )
}
