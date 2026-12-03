import Link from 'next/link'
import { ProductVisual } from '@/components/ProductVisual'
import { getProducts } from '@/lib/catalog'
import { formatPrice } from '@/lib/format'
import { insuranceName } from '@/lib/names'
import { SCREEN_REPAIR_COST } from '@/lib/pricing'

export const metadata = { title: 'Assurance mobile' }

export default async function InsurancePage() {
  const insurances = await getProducts('insurance')
  const cheapest = Math.min(...insurances.map((i) => i.tiers?.[0]?.price ?? i.price))
  return (
    <div className="wrap">
      <header className="grid items-center gap-8 py-10 md:grid-cols-[1fr_auto] md:py-14">
        <div>
          <h1 className="display-medium mb-3">Assurance mobile</h1>
          <p className="lead mb-0 text-muted">
            Elle se choisit avec votre téléphone, avec ou sans forfait, à un prix fixé selon le téléphone : pas de palier à calculer.
          </p>
        </div>
        {insurances[0] && <ProductVisual product={insurances[0]} className="h-40 w-40" />}
      </header>

      <section className="mb-10 grid gap-6 bg-warm p-6 md:grid-cols-3 md:p-8" aria-labelledby="pourquoi">
        <h2 id="pourquoi" className="visually-hidden">Ce que l’assurance vous évite</h2>
        <div>
          <p className="mb-1 text-[2.5rem] font-bold leading-none">{formatPrice(SCREEN_REPAIR_COST)}</p>
          <p className="mb-0">le coût moyen d’une réparation d’écran, à votre charge sans assurance</p>
        </div>
        <div>
          <p className="mb-1 text-[2.5rem] font-bold leading-none">{formatPrice(cheapest)}</p>
          <p className="mb-0">par mois pour être couvert contre la casse, l’oxydation et les pannes hors garantie</p>
        </div>
        <div>
          <p className="mb-1 text-[2.5rem] font-bold leading-none">24 h</p>
          <p className="mb-0">pour recevoir un téléphone de remplacement avec la formule Casse + Vol</p>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {insurances.map((insurance) => (
          <article key={insurance.handle} className="card-o p-8">
            <h2 className="h2 mb-1">{insuranceName(insurance)}</h2>
            <p className="text-muted">{insurance.tagline}</p>
            <p className="mb-0 mt-5">
              <span className="price text-[2.5rem]">{formatPrice(insurance.tiers?.[0]?.price ?? insurance.price)}</span>
              <span className="font-bold">/mois</span>
            </p>
            <p className="text-[0.875rem] text-muted">
              Téléphone jusqu’à 500 €. Au-delà : {formatPrice(insurance.tiers?.[1]?.price ?? insurance.price)}/mois.
            </p>
            <ul className="grid gap-2 pl-5">
              {insurance.highlights?.map((h) => <li key={h} className="font-bold">{h}</li>)}
            </ul>
            <p className="mb-0 mt-5 text-muted">{insurance.description}</p>
          </article>
        ))}
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="bg-page-2 p-8">
          <p className="h3">Vous choisissez un téléphone ?</p>
          <p className="text-muted">L’assurance se propose sur la fiche du téléphone, avec son prix exact, puis dans le panier.</p>
          <Link href="/telephones" className="btn btn-strong">Choisir un téléphone</Link>
        </div>
        <div className="bg-page-2 p-8">
          <p className="h3">Déjà acheté votre téléphone ?</p>
          <p className="text-muted">Vous avez 30 jours après la livraison pour l’assurer, depuis votre espace client ou par téléphone.</p>
          <Link href="/aide" className="btn btn-default">Comment faire</Link>
        </div>
      </div>
    </div>
  )
}
