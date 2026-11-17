import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="wrap max-w-2xl py-24">
      <h1 className="text-5xl font-extrabold">Cette page s’est démaillée</h1>
      <p className="mt-4 text-lg text-encre-soft">Le lien est peut-être ancien, ou le produit n’est plus au catalogue.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-primary">Retour à l’accueil</Link>
        <Link href="/telephones" className="btn btn-ghost">Voir les téléphones</Link>
      </div>
    </div>
  )
}
