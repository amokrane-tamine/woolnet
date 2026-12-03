import Link from 'next/link'
import { InsuranceReminder } from '@/components/InsuranceReminder'
import { getT } from '@/lib/locale'
import { PROVIDER_NAME, type PaymentProvider } from '@/lib/pricing'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: t('Commande confirmée', 'Order confirmed') }
}

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string; mode?: string; email?: string; sim?: string; plan?: string; assurer?: string; paiement?: string; fournisseur?: string }>
}) {
  const { n, mode, email, sim, plan, assurer, paiement, fournisseur } = await searchParams
  const { t } = await getT()
  const provider = PROVIDER_NAME[(fournisseur ?? 'carte') as PaymentProvider] ?? ''
  return (
    <div className="wrap max-w-3xl py-14">
      <div className="grid grid-cols-[3.5rem_1fr] gap-6">
        <div className="brand-block h-14 w-14" aria-hidden="true" />
        <div>
          <div className="alert alert-message alert-positive mb-6">
            <div className="alert-icon" />
            <div className="alert-container">
              <div className="alert-text-container">
                <p className="alert-label">{t('Commande confirmée', 'Order confirmed')}</p>
              </div>
            </div>
          </div>
          <h1 className="h1">{t('Merci, votre commande est enregistrée.', 'Thank you, your order has been placed.')}</h1>
          <p className="lead">
            {t('Commande', 'Order')} <strong>{n ?? 'Orange Abrodia'}</strong>.
            {email && <> {t('Un récapitulatif part à', 'A summary is on its way to')} <strong>{email}</strong>.</>}
          </p>
          <ul className="grid gap-2">
            {plan === '1' && sim === 'esim' && <li>{t('Votre QR code eSIM arrive par e-mail dans les 10 minutes.', 'Your eSIM QR code arrives by email within 10 minutes.')}</li>}
            {plan === '1' && sim !== 'esim' && <li>{t('Votre carte SIM est livrée avec la commande.', 'Your SIM card is delivered with the order.')}</li>}
            {paiement === '24x' && <li>{t('Paiement en 24 fois sans frais : la première mensualité est prélevée à l’expédition.', '24 interest-free instalments: the first one is taken when your order ships.')}</li>}
            {(paiement === '4x' || paiement === '12x') && (
              <li>{t(`Paiement en ${paiement.replace('x', '')} fois sans frais avec ${provider} : la première échéance est prélevée aujourd’hui.`, `${paiement.replace('x', '')} interest-free payments with ${provider}: the first one is taken today.`)}</li>
            )}
            <li>{t('Suivi de livraison envoyé dès l’expédition.', 'Tracking sent as soon as your order ships.')}</li>
          </ul>

          {assurer === '1' && <InsuranceReminder />}

          <p className="mt-8 text-[0.875rem] text-muted">
            {mode === 'medusa'
              ? t('Commande créée dans Medusa : retrouvez-la dans l’admin, rubrique Commandes.', 'Order created in Medusa: find it in the admin under Orders.')
              : t('Mode démo : la commande est simulée, aucun backend n’est connecté.', 'Demo mode: the order is simulated, no backend is connected.')}
          </p>
          <Link href="/" className="btn btn-default">{t('Retour à l’accueil', 'Back to home')}</Link>
        </div>
      </div>
    </div>
  )
}
