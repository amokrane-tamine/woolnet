import type { Spec } from '@/lib/types'

export function Specs({ specs, title = 'Caractéristiques' }: { specs: Spec[]; title?: string }) {
  if (!specs.length) return null
  return (
    <section aria-labelledby="specs-title">
      <h2 id="specs-title" className="text-3xl">{title}</h2>
      <dl className="mt-6 grid gap-x-10 sm:grid-cols-2">
        {specs.map((spec) => (
          <div key={spec.label} className="flex justify-between gap-6 border-b border-laine-deep py-3">
            <dt className="text-encre-soft">{spec.label}</dt>
            <dd className="text-right font-bold">{spec.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
