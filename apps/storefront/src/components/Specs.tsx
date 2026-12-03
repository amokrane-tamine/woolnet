import type { Spec } from '@/lib/types'

export function Specs({ specs, title = 'Caractéristiques' }: { specs: Spec[]; title?: string }) {
  if (!specs.length) return null
  return (
    <section aria-labelledby="specs-title">
      <h2 id="specs-title" className="h3">{title}</h2>
      <dl className="m-0 mt-4 grid gap-x-10 sm:grid-cols-2">
        {specs.map((spec) => (
          <div key={spec.label} className="flex justify-between gap-6 border-b-1 border-line-muted py-3">
            <dt className="text-muted">{spec.label}</dt>
            <dd className="m-0 text-right font-bold">{spec.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
