# Orange Abrodia (ex-Woolnet)

Site e-commerce d'**Orange Abrodia**, filiale fictive du groupe Orange, conçu pour la formation aux métiers du e-commerce, du CRO et des ventes additionnelles. Le site s'appelait Woolnet ; il est désormais au design Orange (OUDS Web 1.6) et suit les bonnes pratiques du diagnostic « Digital additional sales acceleration » (Sofrecom, novembre 2026).

Les visiteurs peuvent :

- souscrire à un forfait mobile seul ;
- prendre un forfait avec un téléphone remisé (engagement 24 mois) ;
- acheter un téléphone sans forfait, neuf ou reconditionné, et faire reprendre l'ancien ;
- acheter un objet connecté, avec ou sans l'option qui va avec (montre eSIM, box 5G) ;
- ajouter des accessoires compatibles, seuls ou en pack ;
- assurer leur téléphone, uniquement s'ils en achètent un, ou dans les 30 jours ;
- payer tout le panier en 24 fois sans frais (simulé).

Marques, produits et prix sont fictifs. Le paiement et le crédit sont simulés. Le site n'est pas indexé par les moteurs de recherche et rappelle en haut de chaque page qu'il s'agit d'une démonstration.

## Architecture

```
apps/
  storefront/   Next.js 16 + Payload CMS 3 (même application)
  backend/      Medusa v2 (catalogue, paniers, commandes, admin)
```

| Brique | Rôle | URL locale |
|---|---|---|
| Next.js | Site public | http://localhost:3000 |
| Payload | Contenus éditoriaux (accueil, bannières, FAQ) | http://localhost:3000/admin |
| Medusa | Catalogue, prix, paniers, commandes | http://localhost:9000/app |

Le storefront fonctionne aussi **sans backend** : si Medusa n'est pas configuré, il lit `apps/storefront/src/data/catalog.json` et simule les commandes ; si Payload n'a pas de base, il lit `src/data/content.json`. C'est ce mode « démo » qui tourne sur Vercel.

## Démarrer en local

Prérequis : Node.js 22, Docker (ou PostgreSQL 16 et Redis installés).

```bash
docker compose up -d                 # PostgreSQL + Redis
npm run setup                        # installe backend et storefront

# Backend Medusa
cp apps/backend/.env.template apps/backend/.env
cd apps/backend
npx medusa db:migrate                # crée les tables et les données de base
npm run seed                         # charge le catalogue Woolnet
npx medusa user -e admin@woolnet.fr -p Woolnet2026
npm run dev                          # http://localhost:9000/app

# Storefront (dans un autre terminal)
cd apps/storefront
cp .env.example .env                 # collez la clé publishable Medusa
npm run seed:cms                     # contenus Payload + compte admin
npm run dev                          # http://localhost:3000
```

La clé publishable se trouve dans l'admin Medusa, rubrique Paramètres > Clés API publishable.

Comptes de démonstration : `admin@woolnet.fr` / `Woolnet2026` (Medusa et Payload, identifiants inchangés).

## Où trouver quoi

| Sujet | Fichier |
|---|---|
| Catalogue de référence (produits, prix, compatibilités) | `apps/storefront/src/data/catalog.json` |
| Import du catalogue dans Medusa | `apps/backend/src/scripts/seed-woolnet.ts` |
| Règles de prix (remise forfait, paliers d'assurance) | `apps/storefront/src/lib/pricing.ts` |
| Les mêmes règles appliquées côté serveur | `apps/backend/src/api/store/woolnet/carts/[id]/lines/route.ts` |
| Règles de cross-sell (compatibilités, pack protection, montée en gamme) | `apps/storefront/src/lib/crosssell.ts` |
| Panier (packs forfait + appareil + assurance) | `apps/storefront/src/lib/cart.tsx` |
| Passage de commande vers Medusa | `apps/storefront/src/lib/actions.ts` |
| Collections Payload | `apps/storefront/src/collections`, `src/globals` |

### Modèle télécom

Medusa ne connaît pas nativement les forfaits ni les remises liées à un abonnement. Les champs propres au télécom sont rangés dans `product.metadata.woolnet` (nom technique conservé) :

- **forfait** : `planFor`, `data`, `network`, `subsidy` (remise sur l'appareil, en centimes) ;
- **téléphone** : `tags` (« nova-s5 », « usb-c », « magnetique ») ;
- **accessoire** : `compatibleWith` (tags acceptés, `*` pour universel), `bundle` pour un pack ;
- **forfait** : `recommendedPhones`, téléphones proposés juste après ce forfait ;
- **objet connecté** : `pairsWith`, téléphones avec lesquels il est proposé ;
- **objet connecté** : `compatiblePlans` ;
- **assurance** : `tiers` (prix mensuel selon le prix du téléphone).

Dans une commande, le forfait et l'assurance valent 0 € (rien à payer le jour de l'achat) et leur prix mensuel est stocké dans les métadonnées de la ligne. Les lignes d'un même pack partagent un `group_id`.

## Langues

Le site est bilingue : anglais par défaut, français par le sélecteur EN / FR en haut de page (cookie `lang`). Les textes de l'interface s'écrivent `t('texte FR', 'English text')` (`src/lib/i18n.ts`, `useT()` côté client, `getT()` côté serveur). Le catalogue anglais est un jeu de surcharges par produit (`src/data/catalog.en.json`) et le contenu éditorial anglais vit dans `src/data/content.en.json`.

## Design Orange (OUDS Web)

Le storefront charge `@ouds/web-orange` 1.6.0 (CSS officiel du thème Orange) : police Helvetica Neue Orange, boutons, liens, tags, champs, alertes, fil d'Ariane et couleurs sémantiques `--bs-color-*`. Tailwind ne sert qu'à la mise en page, ses couleurs pointent vers ces tokens (`apps/storefront/src/app/(frontend)/styles.css`).

Règles appliquées : actions principales en noir (`btn-strong`), une action orange (`btn-brand`) pour la conversion, angles droits, jamais de texte courant en orange, logo officiel (`public/orange-logo.svg`). Le pixel de suivi d'usage intégré au CSS OUDS est désactivé (`:root::after`). Le référentiel complet est dans le projet claude.ai « Site e-commerce » (design system Orange Abrodia).

## Ventes additionnelles

Le détail des pratiques et de leur implémentation est dans [`docs/cross-sell.md`](docs/cross-sell.md). Toutes les règles produit sont écrites une seule fois dans `src/lib/crosssell.ts`, `src/lib/pricing.ts` et `src/lib/tradein.ts`, et chaque suggestion affichée ou ajoutée produit un événement dans `window.dataLayer` (`src/lib/track.ts`).

## Bonnes pratiques CRO et cross-sell à observer

- **Prix double** : sur chaque téléphone, le prix avec forfait et le prix seul sont visibles ensemble.
- **Récapitulatif scindé** : « à payer aujourd'hui » et « puis chaque mois » ne sont jamais additionnés.
- **Téléphone juste après le forfait** : le tiroir propose trois téléphones choisis pour ce forfait, remise et mensualité affichées.
- **Tiroir après ajout** : assurance argumentée, pack essentiel, accessoires compatibles par usage et objet connecté assorti.
- **Assurance argumentée** : choix actif sur la fiche (rien n'est pré-coché, le client répond), coût d'une réparation d'écran affiché, rappel après l'achat.
- **Reprise** : estimation en quatre questions sur la fiche, déduite du prix montré.
- **24 fois sans frais sur tout le panier**, accessoires et objets compris.
- **Compatibilité stricte** : seuls les accessoires compatibles sont proposés, en trois groupes (protéger, charger, écouter) et un pack à prix de pack.
- **Filtres à gauche** : sur les listes, groupes séparés, tri à part au-dessus des résultats, filtres appliqués supprimables, panneau repliable sur mobile.
- **Montée en gamme dans le panier** : « Passez à Illimité : 100 € de moins sur le téléphone ».
- **Rattrapage** : un téléphone acheté seul affiche le prix qu'il aurait avec un forfait.
- **Assurance jamais pré-cochée**, avec confirmation de lecture de la notice au paiement.
- **Formulaire de commande** : une seule page, messages d'erreur qui disent quoi corriger, eSIM proposée par défaut.

## Idées d'exercices

1. Ajouter un téléphone et ses accessoires dans `catalog.json`, relancer le seed, vérifier les compatibilités.
2. Créer une bannière dans Payload sur l'emplacement « Panier » et mesurer son effet.
3. Écrire une nouvelle règle de cross-sell (par exemple, proposer les écouteurs Pulse Buds à partir de 500 € de panier).
4. Créer un pack pour l'Orbis Flip et mesurer son taux d'ajout.
5. Brancher Amplitude ou PostHog sur `window.dataLayer` et suivre l'entonnoir des ventes additionnelles à côté de la conversion principale.
6. Tester une variante : assurance pré-sélectionnée « non » (Espagne) contre choix actif (France).

## Déploiement

- **Storefront** : Vercel, avec `apps/storefront` comme dossier racine. Sans variable d'environnement, le site tourne en mode démo. Pour brancher Medusa, définir `MEDUSA_BACKEND_URL` et `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` ; pour Payload, `DATABASE_URL` et `PAYLOAD_SECRET`.
- **Backend Medusa** : un hébergeur de serveurs Node.js permanents (Railway, Render, Medusa Cloud…) avec PostgreSQL et Redis. Penser à ajouter l'URL du storefront dans `STORE_CORS`.
