/**
 * Remplit Payload avec les contenus de démonstration.
 *   npm run seed:cms
 */
import { getPayload } from 'payload'
import config from './payload.config'
import content from './data/content.json'

const payload = await getPayload({ config })

await payload.updateGlobal({ slug: 'homepage', data: content.homepage })

const existingBanners = await payload.find({ collection: 'banners', limit: 100 })
for (const doc of existingBanners.docs) await payload.delete({ collection: 'banners', id: doc.id })
for (const banner of content.banners) {
  await payload.create({ collection: 'banners', data: { ...banner, active: true } as any })
}

const existingFaq = await payload.find({ collection: 'faq', limit: 100 })
for (const doc of existingFaq.docs) await payload.delete({ collection: 'faq', id: doc.id })
for (const [index, item] of content.faq.entries()) {
  await payload.create({ collection: 'faq', data: { ...item, order: index } as any })
}

const users = await payload.find({ collection: 'users', limit: 1 })
if (!users.docs.length) {
  await payload.create({ collection: 'users', data: { email: 'admin@woolnet.fr', password: 'Woolnet2026' } })
}

console.log('Contenus Woolnet créés dans Payload')
process.exit(0)
