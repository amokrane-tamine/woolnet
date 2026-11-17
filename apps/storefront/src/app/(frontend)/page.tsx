import Link from 'next/link'
import { Banner } from '@/components/Banner'
import { KnitPattern } from '@/components/Knit'
import { PlanCard } from '@/components/PlanCard'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { getBanner, getContent } from '@/lib/content'
import { formatPrice } from '@/lib/format'
import { devicePrice } from '@/lib/pricing'

export default async function HomePage() {
  const [plans, phones, iot, accessories, content, banner] = await Promise.all([
    getProducts('plan'),
    getProducts('phone'),
    getProducts('iot'),
    getProducts('accessory'),
    getContent(),
    getBanner('home'),
  ])
  const phonePlans = plans.filter((plan) => plan.planFor === 'phone')
  const hero = plans.find((plan) => plan.handle === content.homepage.heroPlan) ?? phonePlans[2]
  const bestPlan = [...phonePlans].sort((a, b) => (b.subsidy ?? 0) - (a.subsidy ?? 0))[0]
  const bestPrice = (phone: (typeof phones)[number]) => devicePrice(phone, phone.variants[0], bestPlan)

  return (
    <>
      <section className="relative overflow-hidden border-b border-laine-deep">
        <div className="wrap grid items-stretch gap-10 md:grid-cols-[1.25fr_1fr]">
          <div className="py-14 md:py-24">
            <h1 className="max-w-[14ch] text-5xl font-extrabold md:text-7xl" style={{ fontVariationSettings: "'wdth' 78" }}>
              {content.homepage.heroTitle}
            </h1>
            {content.homepage.heroText && <p className="mt-6 max-w-xl text-lg text-encre-soft">{content.homepage.heroText}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/forfaits" className="btn btn-primary">Comparer les forfaits</Link>
              <Link href="/telephones" className="btn btn-ghost">Voir les téléphones</Link>
            </div>
          </div>

          <div className="relative -mx-5 min-h-[26rem] md:mx-0 md:-mr-[50vw] md:pr-[50vw]">
            <KnitPattern id="hero-knit" className="knit-reveal absolute inset-0" />
            {hero && (
              <div className="relative flex h-full items-center justify-center px-6 py-12 md:justify-start md:pl-12">
                <Link
                  href="/forfaits"
                  className="tag-card block w-72 -rotate-3 shadow-[0_20px_40px_-18px_rgb(23_21_61/0.55)] transition-transform hover:rotate-0"
                >
                  <span className="block text-sm font-bold text-myrtille">{hero.tagline}</span>
                  <span className="mt-2 block font-display text-3xl font-extrabold">{hero.title}</span>
                  <span className="mt-4 block font-display text-6xl font-extrabold leading-none" style={{ fontVariationSettings: "'wdth' 75" }}>
                    {hero.data}
                  </span>
                  <span className="mt-1 block font-bold">en {hero.network}, sans engagement</span>
                  <span className="mt-5 flex items-baseline justify-between border-t-2 border-dashed border-laine-deep pt-4">
                    <span className="font-display text-3xl font-extrabold">{formatPrice(hero.price)}</span>
                    <span className="text-sm text-encre-soft">par mois</span>
                  </span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {content.homepage.reassurance?.length ? (
        <section aria-label="Nos engagements" className="border-b border-laine-deep bg-white">
          <ul className="wrap grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
            {content.homepage.reassurance.map((item) => (
              <li key={item.title}>
                <p className="font-bold">{item.title}</p>
                {item.text && <p className="text-sm text-encre-soft">{item.text}</p>}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="wrap mt-20" aria-labelledby="forfaits-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="forfaits-title" className="text-4xl md:text-5xl">Des forfaits à votre taille</h2>
            <p className="mt-2 text-encre-soft">Appels et SMS illimités partout. Changez de forfait quand vous voulez.</p>
          </div>
          <Link href="/forfaits" className="font-bold text-myrtille underline-offset-4 hover:underline">Comparer en détail</Link>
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
          <h2 id="phones-title" className="text-4xl md:text-5xl">Téléphones, remise comprise</h2>
          <Link href="/telephones" className="font-bold text-myrtille underline-offset-4 hover:underline">Tous les téléphones</Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {phones.slice(0, 4).map((phone) => (
            <ProductCard key={phone.handle} product={phone} bestWithPlan={bestPrice(phone)} />
          ))}
        </div>
      </section>

      <section className="wrap mt-20 grid gap-10 lg:grid-cols-[1fr_2fr]" aria-labelledby="iot-title">
        <div>
          <h2 id="iot-title" className="text-4xl md:text-5xl">Montre, box, bracelet</h2>
          <p className="mt-3 text-encre-soft">
            Certains objets se connectent seuls grâce à une eSIM. Prenez l’option qui va avec et profitez d’une remise sur l’objet.
          </p>
          <Link href="/objets-connectes" className="btn btn-ghost mt-6">Voir les objets connectés</Link>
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
          <h2 id="acc-title" className="text-4xl md:text-5xl">Les accessoires qui vont avec</h2>
          <Link href="/accessoires" className="font-bold text-myrtille underline-offset-4 hover:underline">Trouver ceux de mon téléphone</Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {accessories
            .filter((a) => a.compatibleWith?.some((tag) => tag === '*' || tag === 'usb-c' || tag === 'magnetique'))
            .slice(0, 4)
            .map((accessory) => (
              <ProductCard key={accessory.handle} product={accessory} />
            ))}
        </div>
      </section>
    </>
  )
}
