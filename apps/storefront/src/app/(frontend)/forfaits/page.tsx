import { PlanCard } from '@/components/PlanCard'
import { getProducts } from '@/lib/catalog'
import { getContent } from '@/lib/content'
import { formatPrice } from '@/lib/format'

export const metadata = { title: 'Forfaits mobiles' }

export default async function PlansPage() {
  const [plans, content] = await Promise.all([getProducts('plan'), getContent()])
  const phonePlans = plans.filter((plan) => plan.planFor === 'phone')
  const otherPlans = plans.filter((plan) => plan.planFor !== 'phone')
  const rows: { label: string; value: (p: (typeof plans)[number]) => string }[] = [
    { label: 'Prix', value: (p) => `${formatPrice(p.price)}/mois` },
    { label: 'Data', value: (p) => p.data ?? '' },
    { label: 'Réseau', value: (p) => p.network ?? '' },
    ...Array.from(new Set(phonePlans.flatMap((p) => p.specs.map((s) => s.label))))
      .filter((label) => !['Data', 'Réseau'].includes(label))
      .map((label) => ({ label, value: (p: (typeof plans)[number]) => p.specs.find((s) => s.label === label)?.value ?? 'Non inclus' })),
  ]

  return (
    <div className="wrap">
      <header className="py-14">
        <h1 className="text-5xl font-extrabold md:text-6xl">Forfaits mobiles</h1>
        <p className="mt-3 max-w-2xl text-lg text-encre-soft">
          Sans engagement, appels et SMS illimités. L’engagement de 24 mois n’intervient que si vous prenez un téléphone remisé.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {phonePlans.map((plan) => (
          <div key={plan.handle} id={plan.handle} className="scroll-mt-28 flex">
            <PlanCard plan={plan} headingLevel="h2" />
          </div>
        ))}
      </div>

      <section className="mt-20" aria-labelledby="compare-title">
        <h2 id="compare-title" className="text-4xl">Comparer les forfaits</h2>
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white">
          <table className="w-full min-w-[40rem] text-left">
            <caption className="sr-only">Comparatif des forfaits mobiles Woolnet</caption>
            <thead>
              <tr className="border-b border-laine-deep">
                <td className="p-4" />
                {phonePlans.map((plan) => (
                  <th key={plan.handle} scope="col" className={`p-4 font-display text-xl ${plan.popular ? 'bg-pelote-50' : ''}`}>
                    {plan.title.replace('Woolnet ', '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-laine-deep last:border-0">
                  <th scope="row" className="p-4 font-normal text-encre-soft">{row.label}</th>
                  {phonePlans.map((plan) => (
                    <td key={plan.handle} className={`p-4 font-bold ${plan.popular ? 'bg-pelote-50' : ''}`}>{row.value(plan)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-20" aria-labelledby="iot-plans-title">
        <h2 id="iot-plans-title" className="text-4xl">Pour vos objets connectés</h2>
        <p className="mt-2 text-encre-soft">Une option à ajouter à votre ligne, ou un forfait dédié à la maison.</p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {otherPlans.map((plan) => (
            <div key={plan.handle} id={plan.handle} className="scroll-mt-28 flex">
              <PlanCard plan={plan} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20 max-w-3xl" aria-labelledby="faq-title">
        <h2 id="faq-title" className="text-4xl">Questions fréquentes</h2>
        <div className="mt-6 grid gap-3">
          {content.faq.map((item) => (
            <details key={item.question} className="group rounded-2xl bg-white p-5">
              <summary className="cursor-pointer list-none font-bold marker:hidden">
                <span className="flex justify-between gap-4">
                  {item.question}
                  <span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 text-encre-soft">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
