import { Faq } from '@/components/Faq'
import { getContent } from '@/lib/content'
import { getT } from '@/lib/locale'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: t('Questions fréquentes', 'Frequently asked questions') }
}

export default async function HelpPage() {
  const [{ faq }, { t }] = await Promise.all([getContent(), getT()])
  return (
    <div className="wrap max-w-3xl">
      <h1 className="display-small py-10 mb-0">{t('Questions fréquentes', 'Frequently asked questions')}</h1>
      <Faq items={faq} />
    </div>
  )
}
