'use client'

import { useEffect, useRef } from 'react'
import { initAll } from '@amplitude/unified'
import { useT } from '@/lib/locale-client'

type EngagementGlobal = { updateLanguage?: (locale: string) => Promise<void> }

/**
 * Initialise Amplitude une seule fois, dans le navigateur, avant toute
 * interaction. La clé de projet est publique (ingestion seulement) : elle
 * vient de NEXT_PUBLIC_AMPLITUDE_API_KEY, intégrée au moment du build.
 * Les guides (Guides & Surveys) suivent la langue du site : celle de la page
 * au chargement, puis celle choisie avec le sélecteur EN / FR.
 */
export function Amplitude() {
  const { locale } = useT()
  const initialLocale = useRef(locale)

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY
    if (!key) {
      console.error('[amplitude] NEXT_PUBLIC_AMPLITUDE_API_KEY is not set — no events will be sent')
      return
    }
    initAll(key, {
      serverZone: 'US',
      analytics: { autocapture: true },
      sessionReplay: { sampleRate: 1 },
      engagement: { locale: initialLocale.current },
    })
  }, [])

  useEffect(() => {
    if (locale === initialLocale.current) return
    initialLocale.current = locale
    const engagement = (window as unknown as { engagement?: EngagementGlobal }).engagement
    engagement?.updateLanguage?.(locale).catch(() => {})
  }, [locale])

  return null
}
