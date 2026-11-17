import Link from 'next/link'
import { Banner } from '@/components/Banner'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { getBanner } from '@/lib/content'
import { formatPrice } from '@/lib/format'
import { devicePrice } from '@/lib/pricing'

export const metadata = { title: 'Téléphones' }

type Search = { forfait?: string; marque?: string; tri?: string }

export default async function PhonesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams
  const [phones, plans, banner] = await Promise.all([getProducts('phone'), getProducts('plan'), getBanner('telephones')])
  const phonePlans = plans.filter((p) => p.planFor === 'phone' && (p.subsidy ?? 0) > 0)
  const plan = phonePlans.find((p) => p.handle === params.forfait)
  const brands = Array.from(new Set(phones.map((p) => p.brand).filter(Boolean))) as string[]

  const price = (phone: (typeof phones)[number]) => (plan ? devicePrice(phone, phone.variants[0], plan) : phone.price)
  let list = phones.filter((p) => !params.marque || p.brand === params.marque)
  if (params.tri === 'prix') list = [...list].sort((a, b) => price(a) - price(b))
  if (params.tri === 'avis') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))

  const href = (next: Partial<Search>) => {
    const query = new URLSearchParams()
    const merged = { ...params, ...next }
    Object.entries(merged).forEach(([key, value]) => value && query.set(key, value))
    const qs = query.toString()
    return qs ? `/telephones?${qs}` : '/telephones'
  }
  const chip = (active: boolean) =>
    `rounded-full px-4 py-2 font-bold transition-colors ${active ? 'bg-encre text-white' : 'bg-white hover:bg-laine-deep'}`

  return (
    <div className="wrap">
      <header className="py-14">
        <h1 className="text-5xl font-extrabold md:text-6xl">Téléphones</h1>
        <p className="mt-3 max-w-2xl text-lg text-encre-soft">
          Neufs ou reconditionnés, livrés sans chargeur. Les prix baissent jusqu’à {formatPrice(Math.max(...phonePlans.map((p) => p.subsidy ?? 0)))} avec un forfait.
        </p>
      </header>

      <div className="grid gap-4 rounded-3xl bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-bold">Prix affichés</span>
          <Link href={href({ forfait: undefined })} className={chip(!plan)} aria-current={!plan ? 'true' : undefined}>Sans forfait</Link>
          {phonePlans.map((p) => (
            <Link key={p.handle} href={href({ forfait: p.handle })} className={chip(plan?.handle === p.handle)} aria-current={plan?.handle === p.handle ? 'true' : undefined}>
              Avec {p.title.replace('Woolnet ', '')}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-bold">Marque</span>
          <Link href={href({ marque: undefined })} className={chip(!params.marque)}>Toutes</Link>
          {brands.map((brand) => (
            <Link key={brand} href={href({ marque: brand })} className={chip(params.marque === brand)}>{brand}</Link>
          ))}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            <span className="font-bold">Trier</span>
            <Link href={href({ tri: undefined })} className={chip(!params.tri)}>Sélection</Link>
            <Link href={href({ tri: 'prix' })} className={chip(params.tri === 'prix')}>Prix croissant</Link>
            <Link href={href({ tri: 'avis' })} className={chip(params.tri === 'avis')}>Mieux notés</Link>
          </span>
        </div>
      </div>

      <p className="mt-6 text-sm text-encre-soft" aria-live="polite">
        {list.length} téléphone{list.length > 1 ? 's' : ''}
        {plan ? `, prix avec ${plan.title} et engagement 24 mois` : ''}
      </p>

      <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((phone, index) => (
          <div key={phone.handle} className="contents">
            {plan ? (
              <ProductCard product={phone} bestWithPlan={price(phone)} href={`/telephones/${phone.handle}?forfait=${plan.handle}`} />
            ) : (
              <ProductCard product={phone} bestWithPlan={devicePrice(phone, phone.variants[0], phonePlans[phonePlans.length - 1])} />
            )}
            {index === 2 && banner && (
              <div className="sm:col-span-2 lg:col-span-3">
                <Banner banner={banner} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
