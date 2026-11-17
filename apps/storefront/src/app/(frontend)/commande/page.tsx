import { CheckoutForm } from '@/components/CheckoutForm'

export const metadata = { title: 'Commande' }

export default function CheckoutPage() {
  return (
    <div className="wrap">
      <h1 className="py-12 text-5xl font-extrabold">Finaliser la commande</h1>
      <CheckoutForm />
    </div>
  )
}
