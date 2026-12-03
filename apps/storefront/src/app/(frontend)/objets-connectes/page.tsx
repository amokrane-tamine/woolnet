import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { devicePrice } from '@/lib/pricing'

export const metadata = { title: 'Objets connectés' }

export default async function IotPage() {
  const [items, plans] = await Promise.all([getProducts('iot'), getProducts('plan')])
  return (
    <div className="wrap">
      <header className="py-10 md:py-14">
        <h1 className="display-medium mb-3">Objets connectés</h1>
        <p className="lead mb-0 text-muted">
          Une montre qui appelle sans téléphone, une box 5G pour la maison, un bracelet en Bluetooth. Avec ou sans forfait, et en 24 fois sans frais.
        </p>
      </header>
      <aside className="mb-8 bg-warm p-6" aria-label="Vous gardez votre téléphone ?">
        <p className="h4 mb-1">Vous gardez votre téléphone ?</p>
        <p className="mb-0">Ajoutez une montre à votre ligne avec l’Option Montre : elle partage votre numéro, et la montre est remisée de 100 €.</p>
      </aside>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const plan = plans.find((p) => item.compatiblePlans?.includes(p.handle))
          return <ProductCard key={item.handle} product={item} bestWithPlan={plan ? devicePrice(item, item.variants[0], plan) : undefined} />
        })}
      </div>
    </div>
  )
}
