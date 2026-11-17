import type { GlobalConfig } from 'payload'

/** Contenu éditorial de la page d'accueil */
export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: "Page d'accueil",
  access: { read: () => true },
  fields: [
    { name: 'heroTitle', label: 'Titre principal', type: 'text', required: true },
    { name: 'heroText', label: 'Texte d’accroche', type: 'textarea' },
    { name: 'heroPlan', label: 'Forfait mis en avant (handle)', type: 'text', defaultValue: 'forfait-max' },
    {
      name: 'reassurance',
      label: 'Arguments de réassurance',
      type: 'array',
      fields: [
        { name: 'title', label: 'Titre', type: 'text', required: true },
        { name: 'text', label: 'Texte', type: 'text' },
      ],
    },
  ],
}
