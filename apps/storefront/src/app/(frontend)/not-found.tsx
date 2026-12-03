import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="wrap max-w-2xl py-24">
      <h1 className="display-small">Page introuvable</h1>
      <p className="lead text-muted">Le lien est peut-être ancien, ou le produit n’est plus au catalogue.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-strong">Retour à l’accueil</Link>
        <Link href="/telephones" className="btn btn-default">Voir les téléphones</Link>
      </div>
    </div>
  )
}
