'use client'

import { createContext, useContext, useMemo } from 'react'
import { DEFAULT_LOCALE, type Locale, makeT } from './i18n'

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

/** Textes et formats dans la langue courante, côté client */
export function useT() {
  const locale = useContext(LocaleContext)
  return useMemo(() => makeT(locale), [locale])
}
