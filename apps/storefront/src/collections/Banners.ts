import type { CollectionConfig } from 'payload'

/** Bannières promotionnelles, positionnées par emplacement sur le site */
export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Bannière', plural: 'Bannières' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'placement', 'active'] },
  access: { read: () => true },
  fields: [
    { name: 'title', label: 'Titre', type: 'text', required: true },
    { name: 'text', label: 'Texte', type: 'textarea' },
    {
      name: 'placement',
      label: 'Emplacement',
      type: 'select',
      required: true,
      options: [
        { label: 'Accueil', value: 'home' },
        { label: 'Liste des téléphones', value: 'telephones' },
        { label: 'Panier', value: 'panier' },
      ],
    },
    { name: 'ctaLabel', label: 'Libellé du bouton', type: 'text' },
    { name: 'ctaHref', label: 'Lien du bouton', type: 'text' },
    {
      name: 'tone',
      label: 'Couleur',
      type: 'select',
      defaultValue: 'pelote',
      options: [
        { label: 'Pelote (rose)', value: 'pelote' },
        { label: 'Myrtille (bleu)', value: 'myrtille' },
        { label: 'Citron (jaune)', value: 'citron' },
      ],
    },
    { name: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
  ],
}
