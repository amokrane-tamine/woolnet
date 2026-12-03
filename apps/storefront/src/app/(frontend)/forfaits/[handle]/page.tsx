import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumb } from '@/components/Breadcrumb'
import { DetailsDialog } from '@/components/DetailsDialog'
import { ProductFaq } from '@/components/Faq'
import { PlanCard } from '@/components/PlanCard'
import { ProductVisual } from '@/components/ProductVisual'
import { Specs } from '@/components/Specs'
import { getProduct, getProducts } from '@/lib/catalog'
import { recommendedPhones } from '@/lib/crosssell'
import { productFaq } from '@/lib/faq'
import { productUrl } from '@/lib/format'
import { getT } from '@/lib/locale'
import { devicePrice, installment, isEligiblePlan } from '@/lib/pricing'

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const [product, { t, fp }] = await Promise.all([getProduct((await params).handle), getT()])
  if (!product) return { title: t('Forfait', 'Plan') }
  return {
    title: product.title,
    description: t(
      `${product.title} : ${product.data ?? ''} pour ${fp(product.price)}/mois. ${product.tagline ?? ''}`,
      `${product.title}: ${product.data ?? ''} for ${fp(product.price)}/month. ${product.tagline ?? ''}`,
    ),
  }
}

/**
 * Page d'un forfait. Elle propose aussitôt les appareils qui vont avec
 * (téléphones remisés pour un forfait mobile, montre ou box pour une option),
 * chacun avec son « Voir plus » et son prix avec ce forfait.
 */
export default async function PlanPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const [plan, all, T] = await Promise.all([getProduct(handle), getProducts(), getT()])
  if (!plan || plan.kind !== 'plan') notFound()
  const { t, fp, perMonth } = T

  const devices =
    plan.planFor === 'phone'
      ? recommendedPhones(all, plan, 4)
      : all.filter((p) => p.kind === 'iot' && isEligiblePlan(p, plan)).slice(0, 4)
  const isPhonePlan = plan.planFor === 'phone'

  return (
    <div className="wrap">
      <div className="py-6">
        <Breadcrumb
          label={t('Fil d’Ariane', 'Breadcrumb')}
          items={[{ href: '/', label: t('Accueil', 'Home') }, { href: '/forfaits', label: t('Forfaits', 'Plans') }, { label: plan.title }]}
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-[22rem_1fr]">
        <div className="flex">
          <PlanCard plan={plan} headingLevel="h2" />
        </div>
        <div>
          <h1 className="h1 mb-2">{plan.title}</h1>
          <p className="lead text-muted">{plan.description}</p>
          <div className="mt-6">
            <Specs title={t('Ce qui est inclus', 'What’s included')} specs={plan.specs} />
          </div>
        </div>
      </div>

      {devices.length > 0 && (
        <section className="mt-20" aria-labelledby="devices-title">
          <h2 id="devices-title" className="h2">
            {isPhonePlan ? t(`Un téléphone avec le ${plan.title}`, `A phone with the ${plan.title}`) : t('L’appareil qui va avec', 'The device that goes with it')}
          </h2>
          <p className="text-muted">
            {(plan.subsidy ?? 0) > 0
              ? t(`Jusqu’à ${fp(plan.subsidy!)} de remise, le reste payable en plusieurs fois sans frais.`, `Up to ${fp(plan.subsidy!)} off, the rest payable in interest-free instalments.`)
              : t('Payable en plusieurs fois sans frais.', 'Payable in interest-free instalments.')}
          </p>
          <ul className="m-0 mt-6 grid max-w-none list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {devices.map((device) => {
              const price = devicePrice(device, device.variants[0], plan)
              return (
                <li key={device.handle} className="card-o flex flex-col p-5">
                  <div className="grid aspect-square place-items-center bg-page-2">
                    <ProductVisual product={device} className="h-2/3 w-2/3" />
                  </div>
                  {device.brand && <p className="mb-0 mt-4 text-[0.875rem] font-bold text-muted">{device.brand}</p>}
                  <h3 className="h4 mb-2 mt-1">{device.title}</h3>
                  <p className="mb-0 text-[0.875rem] text-muted">{isPhonePlan ? t('Téléphone avec ce forfait', 'Phone with this plan') : t('Appareil avec cette option', 'Device with this option')}</p>
                  <p className="mb-0">
                    <span className="price text-[1.75rem]">{fp(price)}</span>
                    {price < device.price && <span className="ms-2 text-[0.875rem] text-muted line-through">{fp(device.price)}</span>}
                  </p>
                  <p className="mb-0 text-[0.875rem]">
                    {t('ou', 'or')} {fp(installment(price))}{perMonth} {t('pendant 24 mois', 'for 24 months')}, {t('puis forfait', 'plus plan')} {fp(plan.price)}{perMonth}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                    <Link href={`${productUrl(device)}?forfait=${plan.handle}`} className="btn btn-strong btn-small">
                      {t('Choisir', 'Choose')}
                    </Link>
                    <DetailsDialog product={device} priceLine={`${fp(price)} ${t('avec ce forfait', 'with this plan')}`} />
                  </div>
                </li>
              )
            })}
          </ul>
          {isPhonePlan && (
            <Link href={`/telephones?forfait=${plan.handle}`} className="link link-chevron mt-6 inline-flex">
              {t('Tous les téléphones avec ce forfait', 'All phones with this plan')}
            </Link>
          )}
        </section>
      )}

      <ProductFaq title={t(`Questions sur le ${plan.title}`, `Questions about the ${plan.title}`)} items={productFaq(plan, all, T)} />
    </div>
  )
}
