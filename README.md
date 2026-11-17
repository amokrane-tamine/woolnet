# Woolnet

Site e-commerce d'un opérateur télécom fictif, conçu pour la formation aux métiers du e-commerce, du CRO et du cross-sell.

Les visiteurs peuvent :

- souscrire à un forfait mobile seul ;
- prendre un forfait avec un téléphone remisé (engagement 24 mois) ;
- acheter un téléphone sans forfait, neuf ou reconditionné ;
- acheter un objet connecté, avec ou sans l'option qui va avec (montre eSIM, box 5G) ;
- ajouter des accessoires compatibles avec leur appareil ;
- assurer leur téléphone (Woolnet Protect), uniquement s'ils en achètent un.

Marques, produits et prix sont fictifs. Le paiement est simulé.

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

Comptes de démonstration : `admin@woolnet.fr` / `Woolnet2026` (Medusa et Payload).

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

Medusa ne connaît pas nativement les forfaits ni les remises liées à un abonnement. Les champs propres au télécom sont rangés dans `product.metadata.woolnet` :

- **forfait** : `planFor`, `data`, `network`, `subsidy` (remise sur l'appareil, en centimes) ;
- **téléphone** : `tags` (« nova-s5 », « usb-c », « magnetique ») ;
- **accessoire** : `compatibleWith` (tags acceptés, `*` pour universel) ;
- **objet connecté** : `compatiblePlans` ;
- **assurance** : `tiers` (prix mensuel selon le prix du téléphone).

Dans une commande, le forfait et l'assurance valent 0 € (rien à payer le jour de l'achat) et leur prix mensuel est stocké dans les métadonnées de la ligne. Les lignes d'un même pack partagent un `group_id`.

## Bonnes pratiques CRO et cross-sell à observer

- **Prix double** : sur chaque téléphone, le prix avec forfait et le prix seul sont visibles ensemble.
- **Récapitulatif scindé** : « à payer aujourd'hui » et « puis chaque mois » ne sont jamais additionnés.
- **Tiroir après ajout** : assurance, pack protection et accessoires compatibles, juste après l'ajout d'un téléphone.
- **Compatibilité stricte** : seuls les accessoires compatibles sont proposés, et la page Accessoires se filtre par appareil.
- **Montée en gamme dans le panier** : « Passez à Illimité : 100 € de moins sur le téléphone ».
- **Rattrapage** : un téléphone acheté seul affiche le prix qu'il aurait avec un forfait.
- **Assurance jamais pré-cochée**, avec confirmation de lecture de la notice au paiement.
- **Formulaire de commande** : une seule page, messages d'erreur qui disent quoi corriger, eSIM proposée par défaut.

## Idées d'exercices

1. Ajouter un téléphone et ses accessoires dans `catalog.json`, relancer le seed, vérifier les compatibilités.
2. Créer une bannière dans Payload sur l'emplacement « Panier » et mesurer son effet.
3. Écrire une nouvelle règle de cross-sell (par exemple, proposer les Woolbuds à partir de 500 € de panier).
4. Ajouter un paiement en plusieurs fois sur les téléphones.
5. Brancher un outil d'analytics et instrumenter le tunnel (vue produit, ajout, tiroir, commande).

## Déploiement

- **Storefront** : Vercel, avec `apps/storefront` comme dossier racine. Sans variable d'environnement, le site tourne en mode démo. Pour brancher Medusa, définir `MEDUSA_BACKEND_URL` et `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` ; pour Payload, `DATABASE_URL` et `PAYLOAD_SECRET`.
- **Backend Medusa** : un hébergeur de serveurs Node.js permanents (Railway, Render, Medusa Cloud…) avec PostgreSQL et Redis. Penser à ajouter l'URL du storefront dans `STORE_CORS`.
