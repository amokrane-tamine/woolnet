import Link from 'next/link'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { isCompatible } from '@/lib/crosssell'

export const metadata = { title: 'Accessoires' }

type Search = { appareil?: string; type?: string }

export default async function AccessoriesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams
  const all = await getProducts()
  const accessories = all.filter((p) => p.kind === 'accessory')
  const devices = all.filter((p) => p.kind === 'phone' || p.kind === 'iot')
  const device = devices.find((d) => d.handle === params.appareil)
  const types = Array.from(new Set(accessories.map((a) => a.accessoryType).filter(Boolean))) as string[]

  const list = accessories
    .filter((a) => !device || isCompatible(a, device))
    .filter((a) => !params.type || a.accessoryType === params.type)

  const href = (next: Partial<Search>) => {
    const query = new URLSearchParams()
    Object.entries({ ...params, ...next }).forEach(([k, v]) => v && query.set(k, v))
    const qs = query.toString()
    return qs ? `/accessoires?${qs}` : '/accessoires'
  }
  const chip = (active: boolean) =>
    `rounded-full px-4 py-2 font-bold transition-colors ${active ? 'bg-encre text-white' : 'bg-white hover:bg-laine-deep'}`

  return (
    <div className="wrap">
      <header className="py-14">
        <h1 className="text-5xl font-extrabold md:text-6xl">Accessoires</h1>
        <p className="mt-3 max-w-2xl text-lg text-encre-soft">Choisissez votre appareil : on n’affiche que ce qui lui va.</p>
      </header>

      <div className="grid gap-4 rounded-3xl bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-bold">Mon appareil</span>
          <Link href={href({ appareil: undefined })} className={chip(!device)}>Tous</Link>
          {devices.map((d) => (
            <Link key={d.handle} href={href({ appareil: d.handle })} className={chip(device?.handle === d.handle)} aria-current={device?.handle === d.handle ? 'true' : undefined}>
              {d.title}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-bold">Type</span>
          <Link href={href({ type: undefined })} className={chip(!params.type)}>Tous</Link>
          {types.map((type) => (
            <Link key={type} href={href({ type })} className={chip(params.type === type)}>{type}</Link>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-encre-soft" aria-live="polite">
        {list.length} accessoire{list.length > 1 ? 's' : ''}
        {device ? ` compatible${list.length > 1 ? 's' : ''} avec ${device.title}` : ''}
      </p>
      {list.length ? (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {list.map((accessory) => (
            <ProductCard key={accessory.handle} product={accessory} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-3xl bg-white p-10 text-center">
          <p className="font-bold">Aucun accessoire de ce type pour cet appareil.</p>
          <Link href={href({ type: undefined })} className="btn btn-ghost mt-4">Voir tous les types</Link>
        </div>
      )}
    </div>
  )
}
