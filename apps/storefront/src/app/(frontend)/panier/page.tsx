import { Banner } from '@/components/Banner'
import { CartView } from '@/components/CartView'
import { getBanner } from '@/lib/content'

export const metadata = { title: 'Panier' }

export default async function CartPage() {
  const banner = await getBanner('panier')
  return (
    <div className="wrap">
      <h1 className="display-small py-10 mb-0">Votre panier</h1>
      <CartView banner={<Banner banner={banner} />} />
    </div>
  )
}
