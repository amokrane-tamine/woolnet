import { ProductFaq } from '@/components/Faq'
import { InsuranceOffers } from '@/components/InsuranceOffers'
import { ProductVisual } from '@/components/ProductVisual'
import { getProducts } from '@/lib/catalog'
import { insuranceFaq } from '@/lib/faq'
import { getT } from '@/lib/locale'

export async function generateMetadata() {
  const { t } = await getT()
  return {
    title: t('Assurance mobile', 'Mobile insurance'),
    description: t('Assurez votre téléphone contre la casse et le vol, à un prix fixé selon le téléphone.', 'Insure your phone against damage and theft, at a price set for your phone.'),
  }
}

export default async function InsurancePage() {
  const [products, T] = await Promise.all([getProducts(), getT()])
  const { t, fp, perMonth } = T
  const insurances = products.filter((p) => p.kind === 'insurance')
  const phones = products.filter((p) => p.kind === 'phone')
  const cheapest = Math.min(...insurances.map((i) => i.tiers?.[0]?.price ?? i.price))
  return (
    <div className="wrap">
      <header className="grid items-center gap-8 py-10 md:grid-cols-[1fr_auto] md:py-14">
        <div>
          <h1 className="display-medium mb-3">{t('Assurance mobile', 'Mobile insurance')}</h1>
          <p className="lead mb-0 text-muted">
            {t(
              'Elle se choisit avec votre téléphone, avec ou sans forfait, à un prix fixé selon le téléphone : pas de palier à calculer.',
              'You choose it with your phone, with or without a plan, at a price set for that phone: no price bands to work out.',
            )}
          </p>
        </div>
        {insurances[0] && <ProductVisual product={insurances[0]} className="h-40 w-40" />}
      </header>

      <section className="mb-10 grid border-1 border-line-muted md:grid-cols-2" aria-labelledby="pourquoi">
        <h2 id="pourquoi" className="visually-hidden">{t('Ce que l’assurance change', 'What insurance changes')}</h2>
        <div className="p-6 md:p-8">
          <p className="h4 mb-3">{t('Sans assurance', 'Without insurance')}</p>
          <ul className="m-0 grid gap-2 ps-5">
            <li>{t('Écran cassé : la réparation est à vos frais, souvent plusieurs centaines d’euros', 'Broken screen: you pay for the repair, often several hundred euros')}</li>
            <li>{t('Panne hors garantie ou oxydation : à vos frais aussi', 'Out-of-warranty fault or water damage: also at your expense')}</li>
            <li>{t('Vol : un nouveau téléphone à racheter', 'Theft: a new phone to buy')}</li>
          </ul>
        </div>
        <div className="bg-positive-bg p-6 md:p-8">
          <p className="h4 mb-3">{t('Avec l’assurance', 'With insurance')}</p>
          <ul className="m-0 grid gap-2 ps-5">
            <li>{t('Réparation ou remplacement, vous ne payez que la franchise', 'Repair or replacement, you only pay the excess')}</li>
            <li>{t('Casse, oxydation et pannes hors garantie couvertes', 'Damage, water damage and out-of-warranty faults covered')}</li>
            <li>{t('Avec Casse + Vol : un téléphone de remplacement livré en 24 h', 'With Damage + Theft: a replacement phone delivered within 24 h')}</li>
          </ul>
          <p className="mb-0 mt-4 font-bold">{t('Dès', 'From')} {fp(cheapest)}{perMonth}, {t('résiliable chaque mois après 12 mois', 'cancel any month after 12 months')}</p>
        </div>
      </section>

      <InsuranceOffers insurances={insurances} phones={phones} />

      <ProductFaq title={t('Questions sur l’assurance mobile', 'Questions about mobile insurance')} items={insuranceFaq(T)} />
    </div>
  )
}
