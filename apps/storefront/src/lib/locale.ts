import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { DEFAULT_LOCALE, isLocale, type Locale, LOCALE_COOKIE, makeT } from './i18n'

/** Langue de la requête, lue dans le cookie `lang` */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value
  return isLocale(value) ? value : DEFAULT_LOCALE
})

export async function getT() {
  return makeT(await getLocale())
}
