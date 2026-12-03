import Link from 'next/link'
import { Banner } from '@/components/Banner'
import { PlanCard } from '@/components/PlanCard'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { getBanner, getContent } from '@/lib/content'
import { getT } from '@/lib/locale'
import { devicePrice, installment, INSTALLMENT_MONTHS } from '@/lib/pricing'

export default async function HomePage() {
  const [plans, phones, iot, accessories, content, banner, { t, fp, perMonth }] = await Promise.all([
    getProducts('plan'),
    getProducts('phone'),
    getProducts('iot'),
    getProducts('accessory'),
    getContent(),
    getBanner('home'),
    getT(),
  ])
  const phonePlans = plans.filter((plan) => plan.planFor === 'phone')
  const hero = plans.find((plan) => plan.handle === content.homepage.heroPlan) ?? phonePlans[2]
  const bestPlan = [...phonePlans].sort((a, b) => (b.subsidy ?? 0) - (a.subsidy ?? 0))[0]
  const bestPrice = (phone: (typeof phones)[number]) => devicePrice(phone, phone.variants[0], bestPlan)
  const packs = accessories.filter((a) => a.bundle?.length)
  const flagship = phones[0]

  return (
    <>
      <section className="border-b-1 border-line-muted" data-guide="tour-start">
        <div className="wrap grid items-center gap-10 py-12 md:grid-cols-[1.2fr_1fr] md:py-20">
          <div>
            <h1 className="display-large mb-6">{content.homepage.heroTitle}</h1>
            {content.homepage.heroText && <p className="lead text-muted">{content.homepage.heroText}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/forfaits" className="btn btn-brand">{t('Choisir mon forfait', 'Choose my plan')}</Link>
              <Link href="/telephones" className="btn btn-default">{t('Voir les téléphones', 'See phones')}</Link>
            </div>
          </div>

          {hero && (
            <div className="grid grid-cols-[1fr_auto] gap-0">
              <div className="brand-block flex min-h-[20rem] flex-col justify-between p-8">
                <p className="mb-0 font-bold">{hero.title}</p>
                <div>
                  <p className="mb-0 text-[4.5rem] font-bold leading-none tracking-[-0.04em]">{hero.data}</p>
                  <p className="mb-6 font-bold">{t(`en ${hero.network}, sans engagement`, `on ${hero.network}, no commitment`)}</p>
                  <p className="mb-0 text-[2rem] font-bold leading-none">
                    {fp(hero.price)}
                    <span className="text-[1rem]">{perMonth}</span>
                  </p>
                </div>
              </div>
              <div className="grid w-24 grid-rows-[1fr_6rem] md:w-32 md:grid-rows-[1fr_8rem]">
                <div className="bg-warm" />
                <div className="bg-[#000]" />
              </div>
            </div>
          )}
        </div>
      </section>

      {content.homepage.reassurance?.length ? (
        <section aria-label={t('Nos engagements', 'Our promises')} className="bg-page-2">
          <ul className="wrap my-0 grid list-none gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
            {content.homepage.reassurance.map((item) => (
              <li key={item.title}>
                <p className="mb-1 font-bold">{item.title}</p>
                {item.text && <p className="mb-0 text-[0.875rem] text-muted">{item.text}</p>}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="wrap mt-20" aria-labelledby="forfaits-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="forfaits-title" className="h2 mb-1">{t('Des forfaits à votre taille', 'Plans that fit you')}</h2>
            <p className="mb-0 text-muted">{t('Appels et SMS illimités partout. Le téléphone est proposé dès le forfait choisi.', 'Unlimited calls and texts everywhere. A phone is offered as soon as you pick your plan.')}</p>
          </div>
          <Link href="/forfaits" className="link link-chevron">{t('Comparer en détail', 'Compare in detail')}</Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {phonePlans.map((plan) => (
            <PlanCard key={plan.handle} plan={plan} />
          ))}
        </div>
      </section>

      <div className="wrap mt-16">
        <Banner banner={banner} />
      </div>

      <section className="wrap mt-20" aria-labelledby="phones-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="phones-title" className="h2 mb-1">{t('Téléphones, remise comprise', 'Phones, discount included')}</h2>
            {flagship && (
              <p className="mb-0 text-muted">
                {t(
                  `Le ${flagship.title} dès ${fp(bestPrice(flagship))} avec un forfait, ou ${fp(installment(flagship.price))}/mois en ${INSTALLMENT_MONTHS} fois sans frais.`,
                  `The ${flagship.title} from ${fp(bestPrice(flagship))} with a plan, or ${fp(installment(flagship.price))}/month over ${INSTALLMENT_MONTHS} interest-free instalments.`,
                )}
              </p>
            )}
          </div>
          <Link href="/telephones" className="link link-chevron">{t('Tous les téléphones', 'All phones')}</Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {phones.slice(0, 4).map((phone) => (
            <ProductCard key={phone.handle} product={phone} bestWithPlan={bestPrice(phone)} />
          ))}
        </div>
      </section>

      <section className="wrap mt-20 grid gap-10 lg:grid-cols-[1fr_2fr]" aria-labelledby="iot-title">
        <div>
          <h2 id="iot-title" className="h2">{t('Montre, box, bracelet', 'Watch, box, band')}</h2>
          <p className="text-muted">
            {t('Vous gardez votre téléphone ? Une montre eSIM partage votre numéro avec l’Option Montre à 5 €/mois, et elle est remisée de 100 €.', 'Keeping your phone? An eSIM watch shares your number with the Watch Option at €5/month, and the watch is €100 off.')}
          </p>
          <Link href="/objets-connectes" className="btn btn-default mt-2">{t('Voir les objets connectés', 'See connected devices')}</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          {iot.map((item) => {
            const plan = plans.find((p) => item.compatiblePlans?.includes(p.handle))
            return <ProductCard key={item.handle} product={item} bestWithPlan={plan ? devicePrice(item, item.variants[0], plan) : undefined} />
          })}
        </div>
      </section>

      <section className="wrap mt-20" aria-labelledby="acc-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="acc-title" className="h2 mb-1">{t('Les packs essentiels', 'Essentials packs')}</h2>
            <p className="mb-0 text-muted">{t('Protéger, charger : les trois indispensables de votre téléphone, en un seul article et à prix de pack.', 'Protect, charge: the three must-haves for your phone, in one item at a pack price.')}</p>
          </div>
          <Link href="/accessoires" className="link link-chevron">{t('Trouver ceux de mon téléphone', 'Find the ones for my phone')}</Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packs.map((pack) => (
            <ProductCard key={pack.handle} product={pack} />
          ))}
        </div>
      </section>
    </>
  )
}
