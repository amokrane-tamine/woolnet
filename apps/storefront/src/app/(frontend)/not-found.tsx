import Link from 'next/link'
import { getT } from '@/lib/locale'

export default async function NotFound() {
  const { t } = await getT()
  return (
    <div className="wrap max-w-2xl py-24">
      <h1 className="display-small">{t('Page introuvable', 'Page not found')}</h1>
      <p className="lead text-muted">{t('Le lien est peut-être ancien, ou le produit n’est plus au catalogue.', 'The link may be old, or the product is no longer in the catalogue.')}</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-strong">{t('Retour à l’accueil', 'Back to home')}</Link>
        <Link href="/telephones" className="btn btn-default">{t('Voir les téléphones', 'See phones')}</Link>
      </div>
    </div>
  )
}
