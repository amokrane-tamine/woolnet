import Link from 'next/link'
import { InsuranceReminder } from '@/components/InsuranceReminder'

export const metadata = { title: 'Commande confirmée' }

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string; mode?: string; email?: string; sim?: string; plan?: string; assurer?: string; paiement?: string }>
}) {
  const { n, mode, email, sim, plan, assurer, paiement } = await searchParams
  return (
    <div className="wrap max-w-3xl py-14">
      <div className="grid grid-cols-[3.5rem_1fr] gap-6">
        <div className="brand-block h-14 w-14" aria-hidden="true" />
        <div>
          <div className="alert alert-message alert-positive mb-6">
            <div className="alert-icon" />
            <div className="alert-container">
              <div className="alert-text-container">
                <p className="alert-label">Commande confirmée</p>
              </div>
            </div>
          </div>
          <h1 className="h1">Merci, votre commande est enregistrée.</h1>
          <p className="lead">
            Commande <strong>{n ?? 'Orange Abrodia'}</strong>.
            {email && <> Un récapitulatif part à <strong>{email}</strong>.</>}
          </p>
          <ul className="grid gap-2">
            {plan === '1' && sim === 'esim' && <li>Votre QR code eSIM arrive par e-mail dans les 10 minutes.</li>}
            {plan === '1' && sim !== 'esim' && <li>Votre carte SIM est livrée avec la commande.</li>}
            {paiement === '24x' && <li>Paiement en 24 fois sans frais : la première mensualité est prélevée à l’expédition.</li>}
            <li>Suivi de livraison envoyé dès l’expédition.</li>
          </ul>

          {assurer === '1' && <InsuranceReminder />}

          <p className="mt-8 text-[0.875rem] text-muted">
            {mode === 'medusa'
              ? 'Commande créée dans Medusa : retrouvez-la dans l’admin, rubrique Commandes.'
              : 'Mode démo : la commande est simulée, aucun backend n’est connecté.'}
          </p>
          <Link href="/" className="btn btn-default">Retour à l’accueil</Link>
        </div>
      </div>
    </div>
  )
}
