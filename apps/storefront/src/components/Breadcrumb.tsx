import Link from 'next/link'

export function Breadcrumb({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Fil d’Ariane" className="text-sm text-encre-soft">
      <ol className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex gap-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-encre hover:underline">{item.label}</Link>
            ) : (
              <span aria-current="page" className="text-encre">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
