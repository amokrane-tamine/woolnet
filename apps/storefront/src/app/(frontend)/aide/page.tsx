import { getContent } from '@/lib/content'

export const metadata = { title: 'Questions fréquentes' }

export default async function HelpPage() {
  const { faq } = await getContent()
  return (
    <div className="wrap max-w-3xl">
      <h1 className="py-14 text-5xl font-extrabold">Questions fréquentes</h1>
      <div className="grid gap-3">
        {faq.map((item) => (
          <details key={item.question} className="group rounded-2xl bg-white p-5">
            <summary className="cursor-pointer list-none font-bold">
              <span className="flex justify-between gap-4">
                {item.question}
                <span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
              </span>
            </summary>
            <p className="mt-3 text-encre-soft">{item.answer}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
