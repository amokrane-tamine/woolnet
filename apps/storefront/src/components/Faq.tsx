import type { QA } from '@/lib/faq'

/** Questions fréquentes en accordéon (details natif, bordures fines OUDS) */
export function Faq({ items }: { items: QA[] }) {
  return (
    <div className="border-t-1 border-line-muted">
      {items.map((item) => (
        <details key={item.question} className="group border-b-1 border-line-muted">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
            {item.question}
            <span aria-hidden="true" className="text-[1.5rem] leading-none group-open:hidden">+</span>
            <span aria-hidden="true" className="hidden text-[1.5rem] leading-none group-open:inline">−</span>
          </summary>
          <p className="pb-4 text-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  )
}

/**
 * FAQ d'une page produit, avec ses données structurées schema.org FAQPage :
 * les moteurs de recherche et les assistants génératifs lisent ces réponses.
 */
export function ProductFaq({ title, items }: { title: string; items: QA[] }) {
  if (!items.length) return null
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
  }
  return (
    <section className="mt-20 max-w-3xl" aria-labelledby="faq-produit">
      <h2 id="faq-produit" className="h2">{title}</h2>
      <Faq items={items} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </section>
  )
}
