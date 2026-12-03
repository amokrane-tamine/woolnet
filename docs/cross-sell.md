# Ventes additionnelles : des bonnes pratiques au code

Source : diagnostic « Digital additional sales acceleration », Sofrecom, novembre 2026. Chaque pratique du diagnostic est reprise à l'étape du parcours où elle s'applique.

## Les sept changements du parcours

| # | Pratique du diagnostic | Où sur le site | Fichiers |
|---|---|---|---|
| 1 | Proposer un téléphone dès le forfait choisi | Carte forfait (remise maximale et lien) ; tiroir après « Choisir » : trois téléphones conseillés, remise et mensualité ; badge « Conseillé avec… » et tri en tête sur la liste filtrée par forfait | `PlanCard.tsx`, `AddedDrawer.tsx`, `telephones/page.tsx`, `recommendedPhones` dans `catalog.json` |
| 2 | Proposer un objet connecté à qui garde son téléphone | Tiroir après un forfait seul (« Vous gardez votre téléphone ? ») ; encart sur la page objets connectés ; montre assortie sur la fiche du téléphone et dans le tiroir | `AddedDrawer.tsx`, `objets-connectes/page.tsx`, `pairsWith` |
| 3 | Financer tout le panier en une fois | Mensualité 24 fois sans frais sur les cartes, la fiche, le tiroir, le récapitulatif ; choix du mode de paiement à la commande, accessoires et objets compris (simulé) | `pricing.ts` (`installment`), `CartSummary.tsx`, `CheckoutForm.tsx` |
| 4 | Valoriser la reprise dans le parcours | Estimation en quatre questions sur la fiche, déduite du prix montré ; rappel dans le récapitulatif, versement après contrôle | `TradeInEstimator.tsx`, `tradein.ts` |
| 5 | Expliquer l'assurance par ce qu'elle évite | Sur la fiche, avant le panier : coût d'une réparation d'écran (400 €) face au prix mensuel, choix actif obligatoire, rappel quand le client refuse ; reprise dans le tiroir et le panier | `DeviceConfigurator.tsx`, `CartView.tsx` |
| 6 | Ne montrer que les accessoires qui vont avec le téléphone | Trois groupes courts (protéger, charger, écouter) et un pack à prix de pack, sur la fiche, dans le tiroir, dans le panier ; page Accessoires filtrée par appareil | `crosssell.ts` (`groupedAccessories`, `packFor`), packs dans `catalog.json` |
| 7 | Vendre l'assurance après l'achat aussi | Page de confirmation : 30 jours pour assurer, rappel par SMS (simulé) ; page assurance « Déjà acheté votre téléphone ? » | `InsuranceReminder.tsx`, `assurances/page.tsx` |

## Pratiques complémentaires

- **Offres réservées au site** : le Kestrel Pro 12 affiche « Exclusivité web » et son prix en boutique barré (`webExclusive`, `storePrice`).
- **Assurance au prix du téléphone** : un seul prix affiché, calculé selon le téléphone, sans palier à choisir (`insurancePrice`).
- **Paiement fractionné** : 4 ou 12 fois sans frais avec Klarna ou PayPal dès la fiche (boutons qui ajoutent au panier et ouvrent le paiement), 24 fois avec Orange Abrodia. Avec un téléphone et un forfait, le panier propose par défaut « Tout en mensuel » (mensualité du téléphone et forfait en un seul montant), puis « Comptant + forfait » (`PaymentOptions.tsx`, `defaultPayment`).
- **« Voir plus »** : chaque forfait, assurance, accessoire ou téléphone proposé en vente additionnelle ouvre une fenêtre de détail sans quitter la page (`DetailsDialog.tsx`).
- **FAQ produit pour le GEO** : chaque page de forfait, téléphone, objet connecté, accessoire et la page assurance finit par une FAQ courte générée depuis le catalogue, publiée aussi en données structurées schema.org `FAQPage` (`lib/faq.ts`).
- **Un forfait déjà au panier n'est pas reproposé** : il est associé au téléphone (« Associer mon Forfait Max »), ce qui applique la remise sans créer de second forfait (`attachExistingPlan`).
- **L'assurance s'explique par ce qu'elle change** (sans / avec), sans montant de réparation qui pourrait passer pour un prix.
- **Suivi de l'entonnoir** : vue, ajout ou refus de chaque suggestion, à côté de la conversion principale (`track.ts`, événements `cross_sell_view`, `cross_sell_add`, `insurance_choice`, `payment_choice`, `trade_in_estimate`, `purchase`).
- **Règles produit écrites une fois** : compatibilités, packs, téléphones conseillés et objets assortis vivent dans le catalogue et `crosssell.ts`, utilisés par toutes les pages.

## Choix volontaires

- La reprise n'est pas déduite du montant payé : comme en France, elle est versée après contrôle de l'appareil. Elle est déduite du prix montré pour que le client la voie avant de payer.
- Le choix d'assurance est actif (France) plutôt que « non » présélectionné (Espagne) : c'est la variante qui a fait gagner 1 à 2 points de rattachement. L'autre est un bon exercice de test A/B.
- Les packs sont des produits du catalogue à part entière : le backend Medusa les importe et les facture sans règle de prix supplémentaire.
- Un client qui refuse l'assurance sur la fiche ne la revoit pas dans le tiroir juste après : elle reste proposée dans le panier et après l'achat. Le diagnostic note qu'une insistance plus forte au paiement a fait abandonner des paniers en Roumanie.
