import type { CollectionConfig } from 'payload'

export const Faq: CollectionConfig = {
  slug: 'faq',
  labels: { singular: 'Question', plural: 'FAQ' },
  admin: { useAsTitle: 'question', defaultColumns: ['question', 'topic'] },
  access: { read: () => true },
  fields: [
    { name: 'question', label: 'Question', type: 'text', required: true },
    { name: 'answer', label: 'Réponse', type: 'textarea', required: true },
    {
      name: 'topic',
      label: 'Thème',
      type: 'select',
      options: [
        { label: 'Forfaits', value: 'forfaits' },
        { label: 'Téléphones', value: 'telephones' },
        { label: 'Commande', value: 'commande' },
        { label: 'Assurance', value: 'assurance' },
      ],
    },
    { name: 'order', label: 'Ordre', type: 'number', defaultValue: 0 },
  ],
}
