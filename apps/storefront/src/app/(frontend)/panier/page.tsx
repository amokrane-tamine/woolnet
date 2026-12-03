import { Banner } from '@/components/Banner'
import { CartView } from '@/components/CartView'
import { getBanner } from '@/lib/content'
import { getT } from '@/lib/locale'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: t('Panier', 'Basket') }
}

export default async function CartPage() {
  const [banner, { t }] = await Promise.all([getBanner('panier'), getT()])
  return (
    <div className="wrap">
      <h1 className="display-small py-10 mb-0">{t('Votre panier', 'Your basket')}</h1>
      <CartView banner={<Banner banner={banner} />} />
    </div>
  )
}
