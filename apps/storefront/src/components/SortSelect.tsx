'use client'

import { useRouter } from 'next/navigation'
import { useT } from '@/lib/locale-client'

/** Tri des résultats, séparé des filtres (select OUDS à label flottant) */
export function SortSelect({ current, options }: { current: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter()
  const { t } = useT()
  return (
    <div className="select-input w-full max-w-[16rem]">
      <div className="select-input-container select-input-container-outlined">
        <label htmlFor="tri">{t('Trier par', 'Sort by')}</label>
        <select
          id="tri"
          className="select-input-field"
          value={current}
          onChange={(event) => {
            const option = options.find((o) => o.value === event.target.value)
            if (option) router.push(option.href, { scroll: false })
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
