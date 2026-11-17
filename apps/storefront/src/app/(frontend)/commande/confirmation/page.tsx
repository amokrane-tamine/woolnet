import Link from 'next/link'
import { KnitPattern } from '@/components/Knit'

export const metadata = { title: 'Commande confirmée' }

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string; mode?: string; email?: string; sim?: string; plan?: string }>
}) {
  const { n, mode, email, sim, plan } = await searchParams
  return (
    <div className="wrap max-w-3xl py-14">
      <div className="relative overflow-hidden rounded-[2rem]">
        <KnitPattern id="confirm-knit" stitch="#5148E0" shade="#2A23A3" background="#3B33D1" className="absolute inset-0" />
        <div className="relative m-6 rounded-3xl bg-white p-8 md:m-10">
          <p className="font-bold text-sauge">Commande confirmée</p>
          <h1 className="mt-2 text-4xl font-extrabold md:text-5xl">Merci, c’est dans la maille.</h1>
          <p className="mt-4 text-lg">
            Votre commande <strong>{n ?? 'Woolnet'}</strong> est enregistrée.
            {email && <> Un récapitulatif part à <strong>{email}</strong>.</>}
          </p>
          <ul className="mt-6 grid gap-3">
            {plan === '1' && sim === 'esim' && <li>Votre QR code eSIM arrive par e-mail dans les 10 minutes.</li>}
            {plan === '1' && sim !== 'esim' && <li>Votre carte SIM est livrée avec la commande.</li>}
            <li>Suivi de livraison envoyé dès l’expédition.</li>
          </ul>
          <p className="mt-6 text-sm text-encre-soft">
            {mode === 'medusa'
              ? 'Commande créée dans Medusa : retrouvez-la dans l’admin, rubrique Commandes.'
              : 'Mode démo : la commande est simulée, aucun backend n’est connecté.'}
          </p>
          <Link href="/" className="btn btn-primary mt-8">Retour à l’accueil</Link>
        </div>
      </div>
    </div>
  )
}
