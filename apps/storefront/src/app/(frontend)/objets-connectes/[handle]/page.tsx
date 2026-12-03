import { notFound } from 'next/navigation'
import { Breadcrumb } from '@/components/Breadcrumb'
import { ProductFaq } from '@/components/Faq'
import { DeviceConfigurator } from '@/components/DeviceConfigurator'
import { Specs } from '@/components/Specs'
import { getProduct, getProducts } from '@/lib/catalog'
import { productFaq } from '@/lib/faq'
import { getT } from '@/lib/locale'

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const [product, { t }] = await Promise.all([getProduct((await params).handle), getT()])
  return { title: product?.title ?? t('Objet connecté', 'Connected device'), description: product?.tagline }
}

export default async function IotProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ forfait?: string }>
}) {
  const [{ handle }, { forfait }] = await Promise.all([params, searchParams])
  const product = await getProduct(handle)
  if (!product || product.kind !== 'iot') notFound()

  const [all, T] = await Promise.all([getProducts(), getT()])
  const { t } = T
  const plans = all.filter((p) => p.kind === 'plan')
  // Les accessoires universels (écouteurs) ne sont pas proposés avec un objet connecté
  const products = all.filter((p) => !(p.kind === 'accessory' && p.compatibleWith?.includes('*')))

  return (
    <div className="wrap">
      <div className="py-6">
        <Breadcrumb label={t('Fil d’Ariane', 'Breadcrumb')} items={[{ href: '/', label: t('Accueil', 'Home') }, { href: '/objets-connectes', label: t('Objets connectés', 'Connected devices') }, { label: product.title }]} />
      </div>
      <DeviceConfigurator product={product} plans={plans} insurances={[]} products={products} initialPlan={forfait} />
      <div className="mt-20 grid gap-16 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="about-title">
          <h2 id="about-title" className="h3">{t('En bref', 'In short')}</h2>
          <p className="lead text-muted">{product.description}</p>
        </section>
        <Specs title={t('Caractéristiques', 'Specifications')} specs={product.specs} />
      </div>
      <ProductFaq title={t(`Questions sur ${product.title}`, `Questions about the ${product.title}`)} items={productFaq(product, all, T)} />
    </div>
  )
}
