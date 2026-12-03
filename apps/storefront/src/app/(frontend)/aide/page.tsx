import { Faq } from '@/components/Faq'
import { getContent } from '@/lib/content'

export const metadata = { title: 'Questions fréquentes' }

export default async function HelpPage() {
  const { faq } = await getContent()
  return (
    <div className="wrap max-w-3xl">
      <h1 className="display-small py-10 mb-0">Questions fréquentes</h1>
      <Faq items={faq} />
    </div>
  )
}
