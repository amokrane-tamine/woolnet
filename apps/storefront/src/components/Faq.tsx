/** Questions fréquentes en accordéon (details natif, bordures fines OUDS) */
export function Faq({ items }: { items: { question: string; answer: string }[] }) {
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
