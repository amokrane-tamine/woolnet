import Link from 'next/link'
import { type AppliedFilter, FilterGroup, ListingLayout } from '@/components/Filters'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { isCompatible, packFor, packListPrice } from '@/lib/crosssell'
import { formatPrice, productUrl } from '@/lib/format'
import { buildHref, inRange, listOf, type PriceRange, toggle } from '@/lib/listing'
import type { Product } from '@/lib/types'

export const metadata = { title: 'Accessoires' }

type Search = { appareil?: string; type?: string; prix?: string; tri?: string }

/** Libellés client des types d'accessoires, dans l'ordre d'affichage */
const TYPES = [
  { id: 'Pack', label: 'Packs essentiels' },
  { id: 'Protection', label: 'Protection' },
  { id: 'Charge', label: 'Charge et batterie' },
  { id: 'Audio', label: 'Audio' },
  { id: 'Auto', label: 'Voiture' },
  { id: 'Montre', label: 'Bracelets de montre' },
]
const RANGES: PriceRange[] = [
  { id: 'moins-30', label: 'Moins de 30 €', max: 3000 },
  { id: '30-50', label: 'De 30 à 50 €', min: 3000, max: 5000 },
  { id: 'plus-50', label: 'Plus de 50 €', min: 5000 },
]
const SORTS = [
  { value: 'selection', label: 'Notre sélection' },
  { value: 'prix', label: 'Prix croissant' },
  { value: 'prix-desc', label: 'Prix décroissant' },
  { value: 'avis', label: 'Mieux notés' },
]

export default async function AccessoriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams
  const all = await getProducts()
  const accessories = all.filter((p) => p.kind === 'accessory')
  const devices = all.filter((p) => p.kind === 'phone' || p.kind === 'iot')
  const device = devices.find((d) => d.handle === params.appareil)
  const href = (patch: Partial<Search>) => buildHref('/accessoires', params, patch)

  const chosenTypes = listOf(params.type)
  const range = RANGES.find((r) => r.id === params.prix)
  const matches = (a: Product, skip?: 'appareil' | 'type' | 'prix') =>
    (skip === 'appareil' || !device || isCompatible(a, device)) &&
    (skip === 'type' || !chosenTypes.length || chosenTypes.includes(a.accessoryType ?? '')) &&
    (skip === 'prix' || inRange(a.price, range))

  let list = accessories.filter((a) => matches(a))
  const sort = SORTS.find((s) => s.value === params.tri)?.value ?? 'selection'
  const typeRank = (a: Product) => TYPES.findIndex((t) => t.id === a.accessoryType)
  if (sort === 'selection') list = [...list].sort((a, b) => typeRank(a) - typeRank(b))
  if (sort === 'prix') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'prix-desc') list = [...list].sort((a, b) => b.price - a.price)
  if (sort === 'avis') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))

  const pack = device ? packFor(all, device) : undefined
  const presentTypes = TYPES.filter((t) => accessories.some((a) => a.accessoryType === t.id))

  const applied: AppliedFilter[] = [
    ...(device ? [{ label: `Compatible ${device.title}`, removeHref: href({ appareil: undefined }) }] : []),
    ...chosenTypes.map((id) => ({ label: TYPES.find((t) => t.id === id)?.label ?? id, removeHref: href({ type: toggle(chosenTypes, id).join(',') || undefined }) })),
    ...(range ? [{ label: range.label, removeHref: href({ prix: undefined }) }] : []),
  ]

  const filters = (
    <>
      <FilterGroup
        title="Mon appareil"
        options={[
          { label: 'Tous les appareils', href: href({ appareil: undefined }), active: !device },
          ...devices.map((d) => ({
            label: d.title,
            href: href({ appareil: d.handle }),
            active: device?.handle === d.handle,
            count: accessories.filter((a) => isCompatible(a, d) && matches(a, 'appareil')).length,
          })),
        ]}
      />
      <FilterGroup
        title="Type d’accessoire"
        multiple
        options={presentTypes.map((t) => ({
          label: t.label,
          href: href({ type: toggle(chosenTypes, t.id).join(',') || undefined }),
          active: chosenTypes.includes(t.id),
          count: accessories.filter((a) => a.accessoryType === t.id && matches(a, 'type')).length,
        }))}
      />
      <FilterGroup
        title="Prix"
        options={[
          { label: 'Tous les prix', href: href({ prix: undefined }), active: !range },
          ...RANGES.map((r) => ({
            label: r.label,
            href: href({ prix: r.id }),
            active: range?.id === r.id,
            count: accessories.filter((a) => inRange(a.price, r) && matches(a, 'prix')).length,
          })),
        ]}
      />
    </>
  )

  return (
    <div className="wrap">
      <header className="py-10 md:py-14">
        <h1 className="display-medium mb-3">Accessoires</h1>
        <p className="lead mb-0 text-muted">Choisissez votre appareil à gauche : seuls les accessoires qui lui vont restent affichés.</p>
      </header>

      <ListingLayout
        filters={filters}
        activeCount={applied.length}
        resultLabel={`${list.length} accessoire${list.length > 1 ? 's' : ''}${device ? ` compatible${list.length > 1 ? 's' : ''} avec ${device.title}` : ''}`}
        applied={applied}
        clearHref="/accessoires"
        sort={{ current: sort, options: SORTS.map((s) => ({ ...s, href: href({ tri: s.value === 'selection' ? undefined : s.value }) })) }}
      >
        {pack && !chosenTypes.length && (
          <aside className="mb-6 flex flex-col gap-4 bg-warm p-6 md:flex-row md:items-center md:justify-between" aria-label="Pack conseillé">
            <div>
              <p className="tag tag-small tag-accent mb-2">Prix de pack</p>
              <p className="h4 mb-1">{pack.title}</p>
              <p className="mb-0">
                {pack.tagline} : <strong>{formatPrice(pack.price)}</strong> au lieu de {formatPrice(packListPrice(all, pack))} achetés séparément.
              </p>
            </div>
            <Link href={productUrl(pack)} className="btn btn-strong shrink-0">Voir le pack</Link>
          </aside>
        )}
        {list.length ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((accessory) => (
              <ProductCard key={accessory.handle} product={accessory} />
            ))}
          </div>
        ) : (
          <div className="card-o p-10 text-center">
            <p className="h4">Aucun accessoire ne correspond à ces filtres.</p>
            <Link href={href({ type: undefined, prix: undefined })} className="btn btn-default mt-2">Voir tous les types</Link>
          </div>
        )}
      </ListingLayout>
    </div>
  )
}
