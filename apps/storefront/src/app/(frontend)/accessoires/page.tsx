import Link from 'next/link'
import { type AppliedFilter, FilterGroup, ListingLayout } from '@/components/Filters'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { isCompatible, packFor, packListPrice } from '@/lib/crosssell'
import { productUrl } from '@/lib/format'
import { getT } from '@/lib/locale'
import { buildHref, inRange, listOf, type PriceRange, toggle } from '@/lib/listing'
import type { Product } from '@/lib/types'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: t('Accessoires', 'Accessories'), description: t('Coques, chargeurs, écouteurs : uniquement des accessoires compatibles avec votre appareil.', 'Cases, chargers, earbuds: only accessories that fit your device.') }
}

type Search = { appareil?: string; type?: string; prix?: string; tri?: string }

/** Libellés client des types d'accessoires, dans l'ordre d'affichage */
const TYPES = [
  { id: 'Pack', label: 'Packs essentiels', labelEn: 'Essentials packs' },
  { id: 'Protection', label: 'Protection', labelEn: 'Protection' },
  { id: 'Charge', label: 'Charge et batterie', labelEn: 'Charging and power' },
  { id: 'Audio', label: 'Audio', labelEn: 'Audio' },
  { id: 'Auto', label: 'Voiture', labelEn: 'In-car' },
  { id: 'Montre', label: 'Bracelets de montre', labelEn: 'Watch straps' },
]
const RANGES: PriceRange[] = [
  { id: 'moins-30', label: 'Moins de 30 €', labelEn: 'Under €30', max: 3000 },
  { id: '30-50', label: 'De 30 à 50 €', labelEn: '€30 to €50', min: 3000, max: 5000 },
  { id: 'plus-50', label: 'Plus de 50 €', labelEn: 'Over €50', min: 5000 },
]
const SORTS = [
  { value: 'selection', label: 'Notre sélection', labelEn: 'Our selection' },
  { value: 'prix', label: 'Prix croissant', labelEn: 'Price: low to high' },
  { value: 'prix-desc', label: 'Prix décroissant', labelEn: 'Price: high to low' },
  { value: 'avis', label: 'Mieux notés', labelEn: 'Top rated' },
]

export default async function AccessoriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams
  const [all, { t, fp }] = await Promise.all([getProducts(), getT()])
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
    ...(device ? [{ label: t(`Compatible ${device.title}`, `Fits ${device.title}`), removeHref: href({ appareil: undefined }) }] : []),
    ...chosenTypes.map((id) => ({ label: (ty => (ty ? t(ty.label, ty.labelEn) : id))(TYPES.find((ty) => ty.id === id)), removeHref: href({ type: toggle(chosenTypes, id).join(',') || undefined }) })),
    ...(range ? [{ label: t(range.label, range.labelEn), removeHref: href({ prix: undefined }) }] : []),
  ]

  const filters = (
    <>
      <FilterGroup
        title={t('Mon appareil', 'My device')}
        options={[
          { label: t('Tous les appareils', 'All devices'), href: href({ appareil: undefined }), active: !device },
          ...devices.map((d) => ({
            label: d.title,
            href: href({ appareil: d.handle }),
            active: device?.handle === d.handle,
            count: accessories.filter((a) => isCompatible(a, d) && matches(a, 'appareil')).length,
          })),
        ]}
      />
      <FilterGroup
        title={t('Type d’accessoire', 'Accessory type')}
        multiple
        options={presentTypes.map((ty) => ({
          label: t(ty.label, ty.labelEn),
          href: href({ type: toggle(chosenTypes, ty.id).join(',') || undefined }),
          active: chosenTypes.includes(ty.id),
          count: accessories.filter((a) => a.accessoryType === ty.id && matches(a, 'type')).length,
        }))}
      />
      <FilterGroup
        title={t('Prix', 'Price')}
        options={[
          { label: t('Tous les prix', 'All prices'), href: href({ prix: undefined }), active: !range },
          ...RANGES.map((r) => ({
            label: t(r.label, r.labelEn),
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
        <h1 className="display-medium mb-3">{t('Accessoires', 'Accessories')}</h1>
        <p className="lead mb-0 text-muted">{t('Choisissez votre appareil à gauche : seuls les accessoires qui lui vont restent affichés.', 'Choose your device on the left: only the accessories that fit it stay on screen.')}</p>
      </header>

      <ListingLayout
        filters={filters}
        activeCount={applied.length}
        resultLabel={t(
          `${list.length} accessoire${list.length > 1 ? 's' : ''}${device ? ` compatible${list.length > 1 ? 's' : ''} avec ${device.title}` : ''}`,
          `${list.length} accessor${list.length > 1 ? 'ies' : 'y'}${device ? ` for ${device.title}` : ''}`,
        )}
        applied={applied}
        clearHref="/accessoires"
        sort={{ current: sort, options: SORTS.map((s) => ({ value: s.value, label: t(s.label, s.labelEn), href: href({ tri: s.value === 'selection' ? undefined : s.value }) })) }}
      >
        {pack && !chosenTypes.length && (
          <aside className="mb-6 flex flex-col gap-4 bg-warm p-6 md:flex-row md:items-center md:justify-between" aria-label={t('Pack conseillé', 'Recommended pack')}>
            <div>
              <p className="tag tag-small tag-accent mb-2">{t('Prix de pack', 'Pack price')}</p>
              <p className="h4 mb-1">{pack.title}</p>
              <p className="mb-0">
                {pack.tagline} : <strong>{fp(pack.price)}</strong> {t('au lieu de', 'instead of')} {fp(packListPrice(all, pack))} {t('achetés séparément', 'bought separately')}.
              </p>
            </div>
            <Link href={productUrl(pack)} className="btn btn-strong shrink-0">{t('Voir le pack', 'See the pack')}</Link>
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
            <p className="h4">{t('Aucun accessoire ne correspond à ces filtres.', 'No accessory matches these filters.')}</p>
            <Link href={href({ type: undefined, prix: undefined })} className="btn btn-default mt-2">{t('Voir tous les types', 'See all types')}</Link>
          </div>
        )}
      </ListingLayout>
    </div>
  )
}
