import 'server-only'
import { cache } from 'react'
import fallbackFr from '@/data/content.json'
import fallbackEn from '@/data/content.en.json'
import { getLocale } from './locale'

/**
 * Contenus éditoriaux gérés dans Payload (/admin). Sans base Payload
 * (DATABASE_URL absent, par exemple sur un déploiement de démonstration),
 * on lit src/data/content.json.
 */

export type Banner = {
  title: string
  text?: string | null
  placement: 'home' | 'telephones' | 'panier'
  ctaLabel?: string | null
  ctaHref?: string | null
  tone?: 'pelote' | 'myrtille' | 'citron' | null
}

export type Content = {
  homepage: {
    heroTitle: string
    heroText?: string | null
    heroPlan?: string | null
    reassurance?: { title: string; text?: string | null }[] | null
  }
  banners: Banner[]
  faq: { question: string; answer: string; topic?: string | null }[]
}

async function loadContent(): Promise<Content> {
  const locale = await getLocale()
  const fallback = (locale === 'fr' ? fallbackFr : fallbackEn) as Content
  // Les contenus Payload sont rédigés en français : en anglais, on lit le fichier traduit
  if (!process.env.DATABASE_URL || locale === 'en') return fallback
  try {
    const [{ getPayload }, { default: config }] = await Promise.all([import('payload'), import('@/payload.config')])
    const payload = await getPayload({ config })
    const [homepage, banners, faq] = await Promise.all([
      payload.findGlobal({ slug: 'homepage' }),
      payload.find({ collection: 'banners', where: { active: { equals: true } }, limit: 50 }),
      payload.find({ collection: 'faq', sort: 'order', limit: 50 }),
    ])
    return {
      homepage: homepage?.heroTitle ? (homepage as Content['homepage']) : fallback.homepage,
      banners: banners.docs.length ? (banners.docs as Banner[]) : (fallback.banners as Banner[]),
      faq: faq.docs.length ? (faq.docs as Content['faq']) : fallback.faq,
    }
  } catch (error) {
    console.warn('[abrodia] Payload indisponible, contenus de secours :', (error as Error).message)
    return fallback
  }
}

export const getContent = cache(loadContent)

export async function getBanner(placement: Banner['placement']) {
  const { banners } = await getContent()
  return banners.find((banner) => banner.placement === placement)
}
