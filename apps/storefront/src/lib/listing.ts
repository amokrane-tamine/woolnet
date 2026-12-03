/**
 * Outils des pages de liste (téléphones, accessoires) : filtres dans l'URL,
 * pour que chaque état de liste ait une adresse partageable et fonctionne
 * sans JavaScript.
 */

export type Params = Record<string, string | undefined>

/** Valeurs multiples d'un filtre : « marque=Nova,Kestrel » */
export const listOf = (value?: string) => (value ? value.split(',').filter(Boolean) : [])

export const toggle = (values: string[], value: string) =>
  values.includes(value) ? values.filter((v) => v !== value) : [...values, value]

export function buildHref(base: string, params: Params, patch: Params) {
  const query = new URLSearchParams()
  Object.entries({ ...params, ...patch }).forEach(([key, value]) => value && query.set(key, value))
  const qs = query.toString()
  return qs ? `${base}?${qs}` : base
}

export type PriceRange = { id: string; label: string; labelEn: string; min?: number; max?: number }

export const inRange = (cents: number, range?: PriceRange) =>
  !range || ((range.min === undefined || cents >= range.min) && (range.max === undefined || cents < range.max))
