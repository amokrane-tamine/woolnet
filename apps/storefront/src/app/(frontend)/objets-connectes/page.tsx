import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { devicePrice } from '@/lib/pricing'

export const metadata = { title: 'Objets connectés' }

export default async function IotPage() {
  const [items, plans] = await Promise.all([getProducts('iot'), getProducts('plan')])
  return (
    <div className="wrap">
      <header className="py-14">
        <h1 className="text-5xl font-extrabold md:text-6xl">Objets connectés</h1>
        <p className="mt-3 max-w-2xl text-lg text-encre-soft">
          Une montre qui appelle sans téléphone, une box 5G pour la maison, un bracelet en Bluetooth. Avec ou sans forfait, c’est vous qui choisissez.
        </p>
      </header>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const plan = plans.find((p) => item.compatiblePlans?.includes(p.handle))
          return <ProductCard key={item.handle} product={item} bestWithPlan={plan ? devicePrice(item, item.variants[0], plan) : undefined} />
        })}
      </div>
    </div>
  )
}
