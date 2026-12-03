import { CheckoutForm } from '@/components/CheckoutForm'
import { getT } from '@/lib/locale'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: t('Commande', 'Checkout') }
}

export default async function CheckoutPage() {
  const { t } = await getT()
  return (
    <div className="wrap">
      <h1 className="display-small py-10 mb-0">{t('Finaliser la commande', 'Complete your order')}</h1>
      <CheckoutForm />
    </div>
  )
}
