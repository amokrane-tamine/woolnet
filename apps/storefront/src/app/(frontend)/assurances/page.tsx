import Link from 'next/link'
import { ProductVisual } from '@/components/ProductVisual'
import { getProducts } from '@/lib/catalog'
import { formatPrice } from '@/lib/format'

export const metadata = { title: 'Woolnet Protect' }

export default async function InsurancePage() {
  const insurances = await getProducts('insurance')
  return (
    <div className="wrap">
      <header className="grid items-center gap-8 py-14 md:grid-cols-[1fr_auto]">
        <div>
          <h1 className="text-5xl font-extrabold md:text-6xl">Woolnet Protect</h1>
          <p className="mt-3 max-w-2xl text-lg text-encre-soft">
            L’assurance de votre téléphone, à ajouter au moment de l’achat. Elle se souscrit avec un téléphone Woolnet, avec ou sans forfait.
          </p>
        </div>
        {insurances[0] && <ProductVisual product={insurances[0]} className="h-40 w-40" />}
      </header>
      <div className="grid gap-6 md:grid-cols-2">
        {insurances.map((insurance) => (
          <article key={insurance.handle} className="rounded-3xl bg-white p-8">
            <h2 className="text-3xl">{insurance.title.replace('Woolnet Protect ', '')}</h2>
            <p className="mt-1 text-encre-soft">{insurance.tagline}</p>
            <p className="mt-5">
              <span className="font-display text-4xl font-extrabold">{formatPrice(insurance.tiers?.[0]?.price ?? insurance.price)}</span>
              <span className="font-bold">/mois</span>
            </p>
            <p className="text-sm text-encre-soft">
              Téléphone jusqu’à 500 €. Au-delà : {formatPrice(insurance.tiers?.[1]?.price ?? insurance.price)}/mois.
            </p>
            <ul className="mt-5 grid gap-2">
              {insurance.highlights?.map((h) => <li key={h} className="font-bold">{h}</li>)}
            </ul>
            <p className="mt-5 text-encre-soft">{insurance.description}</p>
          </article>
        ))}
      </div>
      <div className="mt-10 rounded-3xl bg-citron-50 p-8">
        <p className="font-display text-2xl font-bold">Pour souscrire, choisissez d’abord votre téléphone.</p>
        <p className="mt-1 text-encre-soft">L’assurance se propose sur la fiche du téléphone et dans le panier.</p>
        <Link href="/telephones" className="btn btn-primary mt-5">Choisir un téléphone</Link>
      </div>
    </div>
  )
}
