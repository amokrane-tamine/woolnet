import Link from 'next/link'

/** Fil d'Ariane OUDS (séparateur fourni par le CSS) */
export function Breadcrumb({ items, label }: { items: { href?: string; label: string }[]; label: string }) {
  return (
    <nav aria-label={label}>
      <ol className="breadcrumb">
        {items.map((item) => (
          <li key={item.label} className={`breadcrumb-item ${item.href ? '' : 'active'}`} aria-current={item.href ? undefined : 'page'}>
            {item.href ? <Link href={item.href}>{item.label}</Link> : <span>{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
