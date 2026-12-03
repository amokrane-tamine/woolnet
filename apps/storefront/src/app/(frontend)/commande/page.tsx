import { CheckoutForm } from '@/components/CheckoutForm'

export const metadata = { title: 'Commande' }

export default function CheckoutPage() {
  return (
    <div className="wrap">
      <h1 className="display-small py-10 mb-0">Finaliser la commande</h1>
      <CheckoutForm />
    </div>
  )
}
