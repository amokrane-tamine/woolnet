import { Banner } from '@/components/Banner'
import { type AppliedFilter, FilterGroup, ListingLayout } from '@/components/Filters'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { getBanner } from '@/lib/content'
import { recommendedPhones } from '@/lib/crosssell'
import { formatPrice } from '@/lib/format'
import { buildHref, inRange, listOf, type PriceRange, toggle } from '@/lib/listing'
import { planName } from '@/lib/names'
import { devicePrice } from '@/lib/pricing'
import type { Product } from '@/lib/types'

export const metadata = { title: 'Téléphones' }

type Search = { forfait?: string; marque?: string; etat?: string; prix?: string; option?: string; tri?: string }

const RANGES: PriceRange[] = [
  { id: 'moins-300', label: 'Moins de 300 €', max: 30000 },
  { id: '300-700', label: 'De 300 à 700 €', min: 30000, max: 70000 },
  { id: 'plus-700', label: 'Plus de 700 €', min: 70000 },
]
const STATES = [
  { id: 'neuf', label: 'Neuf', test: (p: Product) => !p.refurbished },
  { id: 'reconditionne', label: 'Reconditionné', test: (p: Product) => Boolean(p.refurbished) },
]
const FEATURES = [
  { id: 'magnetique', label: 'Recharge magnétique', test: (p: Product) => Boolean(p.tags?.includes('magnetique')) },
  { id: 'pliable', label: 'Écran pliable', test: (p: Product) => p.handle.includes('flip') },
]
const SORTS = [
  { value: 'selection', label: 'Notre sélection' },
  { value: 'prix', label: 'Prix croissant' },
  { value: 'prix-desc', label: 'Prix décroissant' },
  { value: 'avis', label: 'Mieux notés' },
]

export default async function PhonesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams
  const [phones, plans, banner, all] = await Promise.all([getProducts('phone'), getProducts('plan'), getBanner('telephones'), getProducts()])
  const phonePlans = plans.filter((p) => p.planFor === 'phone' && (p.subsidy ?? 0) > 0)
  const plan = phonePlans.find((p) => p.handle === params.forfait)
  const brands = Array.from(new Set(phones.map((p) => p.brand).filter(Boolean))) as string[]
  const href = (patch: Partial<Search>) => buildHref('/telephones', params, patch)

  const chosenBrands = listOf(params.marque)
  const chosenStates = listOf(params.etat)
  const chosenFeatures = listOf(params.option)
  const range = RANGES.find((r) => r.id === params.prix)
  const price = (phone: Product) => (plan ? devicePrice(phone, phone.variants[0], plan) : phone.price)

  // Chaque groupe est filtré par tous les autres : les nombres affichés sont ceux qu'on obtiendrait
  const matches = (phone: Product, skip?: 'marque' | 'etat' | 'prix' | 'option') =>
    (skip === 'marque' || !chosenBrands.length || chosenBrands.includes(phone.brand ?? '')) &&
    (skip === 'etat' || !chosenStates.length || STATES.some((s) => chosenStates.includes(s.id) && s.test(phone))) &&
    (skip === 'option' || chosenFeatures.every((id) => FEATURES.find((f) => f.id === id)?.test(phone))) &&
    (skip === 'prix' || inRange(price(phone), range))

  // Téléphones conseillés avec le forfait choisi (règle « téléphone adapté au client ») : en tête de la sélection
  const recommended = plan ? recommendedPhones(all, plan).map((p) => p.handle) : []
  let list = phones.filter((phone) => matches(phone))
  if (recommended.length) list = [...list].sort((a, b) => Number(recommended.includes(b.handle)) - Number(recommended.includes(a.handle)))
  const sort = SORTS.find((s) => s.value === params.tri)?.value ?? 'selection'
  if (sort === 'prix') list = [...list].sort((a, b) => price(a) - price(b))
  if (sort === 'prix-desc') list = [...list].sort((a, b) => price(b) - price(a))
  if (sort === 'avis') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))


  const applied: AppliedFilter[] = [
    ...(plan ? [{ label: `Prix avec ${plan.title}`, removeHref: href({ forfait: undefined }) }] : []),
    ...chosenBrands.map((b) => ({ label: b, removeHref: href({ marque: toggle(chosenBrands, b).join(',') || undefined }) })),
    ...chosenStates.map((id) => ({ label: STATES.find((s) => s.id === id)?.label ?? id, removeHref: href({ etat: toggle(chosenStates, id).join(',') || undefined }) })),
    ...chosenFeatures.map((id) => ({ label: FEATURES.find((f) => f.id === id)?.label ?? id, removeHref: href({ option: toggle(chosenFeatures, id).join(',') || undefined }) })),
    ...(range ? [{ label: range.label, removeHref: href({ prix: undefined }) }] : []),
  ]
  const maxSubsidy = Math.max(...phonePlans.map((p) => p.subsidy ?? 0))

  const filters = (
    <>
      <FilterGroup
        title="Acheter avec un forfait"
        options={[
          { label: 'Sans forfait', href: href({ forfait: undefined }), active: !plan },
          ...phonePlans.map((p) => ({ label: `Avec ${p.title}, −${formatPrice(p.subsidy ?? 0)}`, href: href({ forfait: p.handle }), active: plan?.handle === p.handle })),
        ]}
      />
      <FilterGroup
        title="Marque"
        multiple
        options={brands.map((b) => ({
          label: b,
          href: href({ marque: toggle(chosenBrands, b).join(',') || undefined }),
          active: chosenBrands.includes(b),
          count: phones.filter((p) => p.brand === b && matches(p, 'marque')).length,
        }))}
      />
      <FilterGroup
        title="État"
        multiple
        options={STATES.map((s) => ({
          label: s.label,
          href: href({ etat: toggle(chosenStates, s.id).join(',') || undefined }),
          active: chosenStates.includes(s.id),
          count: phones.filter((p) => s.test(p) && matches(p, 'etat')).length,
        }))}
      />
      <FilterGroup
        title={plan ? 'Prix avec le forfait' : 'Prix'}
        options={[
          { label: 'Tous les prix', href: href({ prix: undefined }), active: !range },
          ...RANGES.map((r) => ({
            label: r.label,
            href: href({ prix: r.id }),
            active: range?.id === r.id,
            count: phones.filter((p) => inRange(price(p), r) && matches(p, 'prix')).length,
          })),
        ]}
      />
      <FilterGroup
        title="Fonctionnalités"
        multiple
        options={FEATURES.map((f) => ({
          label: f.label,
          href: href({ option: toggle(chosenFeatures, f.id).join(',') || undefined }),
          active: chosenFeatures.includes(f.id),
          count: phones.filter((p) => f.test(p) && matches(p, 'option')).length,
        }))}
      />
    </>
  )

  return (
    <div className="wrap">
      <header className="py-10 md:py-14">
        <h1 className="display-medium mb-3">Téléphones</h1>
        <p className="lead mb-0 text-muted">
          Neufs ou reconditionnés, jusqu’à {formatPrice(maxSubsidy)} de remise avec un forfait, et en 24 fois sans frais avec leurs accessoires.
        </p>
      </header>

      <ListingLayout
        filters={filters}
        activeCount={applied.length}
        resultLabel={`${list.length} téléphone${list.length > 1 ? 's' : ''}${plan ? `, prix avec ${plan.title} et engagement 24 mois` : ''}`}
        applied={applied}
        clearHref="/telephones"
        sort={{ current: sort, options: SORTS.map((s) => ({ ...s, href: href({ tri: s.value === 'selection' ? undefined : s.value }) })) }}
      >
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((phone, index) => (
              <div key={phone.handle} className="contents">
                {plan ? (
                  <ProductCard
                    product={phone}
                    bestWithPlan={price(phone)}
                    href={`/telephones/${phone.handle}?forfait=${plan.handle}`}
                    badge={recommended.includes(phone.handle) ? `Conseillé avec ${planName(plan)}` : undefined}
                  />
                ) : (
                  <ProductCard product={phone} bestWithPlan={devicePrice(phone, phone.variants[0], phonePlans[phonePlans.length - 1])} />
                )}
                {index === 2 && banner && (
                  <div className="sm:col-span-2 xl:col-span-3">
                    <Banner banner={banner} />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="card-o p-10 text-center">
            <p className="h4">Aucun téléphone ne correspond à ces filtres.</p>
            <a href="/telephones" className="btn btn-default mt-2">Effacer les filtres</a>
          </div>
        )}
      </ListingLayout>
    </div>
  )
}
