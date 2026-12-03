import Link from 'next/link'
import { getT } from '@/lib/locale'
import { FilterPanel } from './FilterPanel'
import { SortSelect } from './SortSelect'

/**
 * Filtres des pages de liste, suivant les recommandations Baymard :
 * - barre latérale à gauche sur ordinateur, groupes séparés par un filet
 *   et titrés, une option par ligne avec son nombre de résultats ;
 * - tri séparé des filtres, au-dessus des résultats ;
 * - rappel des filtres appliqués au-dessus de la liste, chacun supprimable ;
 * - sur mobile, un bouton « Filtres » ouvre le même panneau.
 */

export type FilterOption = { label: string; href: string; active: boolean; count?: number }

export async function FilterGroup({
  title,
  options,
  multiple = false,
}: {
  title: string
  options: FilterOption[]
  multiple?: boolean
}) {
  const { t } = await getT()
  return (
    <section className="border-t-1 border-line-muted py-5 first:border-t-0 first:pt-0" aria-label={title}>
      <h2 className="filter-title">{title}</h2>
      <ul className="m-0 list-none p-0">
        {options.map((option) => (
          <li key={option.label}>
            <Link
              href={option.href}
              scroll={false}
              className="filter-option"
              aria-current={option.active ? 'true' : undefined}
            >
              <span className={`box ${multiple ? '' : 'round'}`} aria-hidden="true">
                {multiple && option.active && (
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#fff" strokeWidth="2.5">
                    <path d="M3 8.5l3.2 3L13 4.5" />
                  </svg>
                )}
              </span>
              <span>{option.label}</span>
              {option.count !== undefined && (
                <span className="count">
                  {option.count}
                  <span className="visually-hidden"> {t('résultat', 'result')}{option.count > 1 ? 's' : ''}</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export type AppliedFilter = { label: string; removeHref: string }

export async function ListingLayout({
  filters,
  activeCount,
  resultLabel,
  applied,
  clearHref,
  sort,
  children,
}: {
  filters: React.ReactNode
  activeCount: number
  resultLabel: string
  applied: AppliedFilter[]
  clearHref: string
  sort: { current: string; options: { value: string; label: string; href: string }[] }
  children: React.ReactNode
}) {
  const { t } = await getT()
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
      <FilterPanel activeCount={activeCount}>{filters}</FilterPanel>

      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-1 border-line-muted pb-4">
          <p className="mb-0 font-bold" aria-live="polite">{resultLabel}</p>
          <SortSelect current={sort.current} options={sort.options} />
        </div>

        {applied.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 py-4">
            <h2 className="visually-hidden">{t('Filtres appliqués', 'Applied filters')}</h2>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {applied.map((filter) => (
                <li key={filter.label}>
                  <Link
                    href={filter.removeHref}
                    scroll={false}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border-1 border-line-strong px-4 text-[0.875rem] font-bold text-ink no-underline hover:bg-surface-2"
                  >
                    {filter.label}
                    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" stroke="currentColor" strokeWidth="2">
                      <path d="M3 3l10 10M13 3L3 13" />
                    </svg>
                    <span className="visually-hidden">{t('(retirer ce filtre)', '(remove this filter)')}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={clearHref} scroll={false} className="link link-small ml-2">{t('Tout effacer', 'Clear all')}</Link>
          </div>
        )}

        <div className={applied.length ? '' : 'pt-6'}>{children}</div>
      </div>
    </div>
  )
}
