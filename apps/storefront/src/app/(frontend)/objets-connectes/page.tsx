import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/catalog'
import { getT } from '@/lib/locale'
import { devicePrice } from '@/lib/pricing'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: t('Objets connectés', 'Connected devices') }
}

export default async function IotPage() {
  const [items, plans, { t }] = await Promise.all([getProducts('iot'), getProducts('plan'), getT()])
  return (
    <div className="wrap">
      <header className="py-10 md:py-14">
        <h1 className="display-medium mb-3">{t('Objets connectés', 'Connected devices')}</h1>
        <p className="lead mb-0 text-muted">
          {t('Une montre qui appelle sans téléphone, une box 5G pour la maison, un bracelet en Bluetooth. Avec ou sans forfait, et en plusieurs fois sans frais.', 'A watch that calls without your phone, a 5G box for home, a Bluetooth band. With or without a plan, and in interest-free instalments.')}
        </p>
      </header>
      <aside className="mb-8 bg-warm p-6" aria-label={t('Vous gardez votre téléphone ?', 'Keeping your phone?')}>
        <p className="h4 mb-1">{t('Vous gardez votre téléphone ?', 'Keeping your phone?')}</p>
        <p className="mb-0">{t('Ajoutez une montre à votre ligne avec l’Option Montre à 5 €/mois : elle partage votre numéro, et la montre est remisée de 100 €.', 'Add a watch to your line with the Watch Option at €5/month: it shares your number, and the watch is €100 off.')}</p>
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
