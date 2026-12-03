import { Faq } from '@/components/Faq'
import { PlanCard } from '@/components/PlanCard'
import { getProducts } from '@/lib/catalog'
import { getContent } from '@/lib/content'
import { formatPrice } from '@/lib/format'
import { planName } from '@/lib/names'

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
      <header className="py-10 md:py-14">
        <h1 className="display-medium mb-3">Forfaits mobiles</h1>
        <p className="lead mb-0 text-muted">
          Sans engagement, appels et SMS illimités. L’engagement de 24 mois n’intervient que si vous prenez un téléphone remisé.
        </p>
      </header>

      <div className="grid gap-6 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {phonePlans.map((plan) => (
          <div key={plan.handle} id={plan.handle} className="scroll-mt-28 flex">
            <PlanCard plan={plan} headingLevel="h2" />
          </div>
        ))}
      </div>

      <section className="mt-20" aria-labelledby="compare-title">
        <h2 id="compare-title" className="h2">Comparer les forfaits</h2>
        <div className="card-o mt-6 overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <caption className="visually-hidden">Comparatif des forfaits mobiles Orange Abrodia</caption>
            <thead>
              <tr className="border-b-1 border-line">
                <td className="p-4" />
                {phonePlans.map((plan) => (
                  <th key={plan.handle} scope="col" className={`p-4 text-[1.25rem] ${plan.popular ? 'bg-accent-bg' : ''}`}>
                    {planName(plan)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b-1 border-line-muted last:border-0">
                  <th scope="row" className="p-4 font-normal text-muted">{row.label}</th>
                  {phonePlans.map((plan) => (
                    <td key={plan.handle} className={`p-4 font-bold ${plan.popular ? 'bg-accent-bg' : ''}`}>{row.value(plan)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-20" aria-labelledby="iot-plans-title">
        <h2 id="iot-plans-title" className="h2">Pour vos objets connectés</h2>
        <p className="text-muted">Vous gardez votre téléphone ? Ajoutez une montre à votre ligne, ou une box 5G pour la maison.</p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {otherPlans.map((plan) => (
            <div key={plan.handle} id={plan.handle} className="scroll-mt-28 flex">
              <PlanCard plan={plan} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20 max-w-3xl" aria-labelledby="faq-title">
        <h2 id="faq-title" className="h2">Questions fréquentes</h2>
        <Faq items={content.faq} />
      </section>
    </div>
  )
}
