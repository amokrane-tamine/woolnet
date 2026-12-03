import { compatibleAccessories, isCompatible, packFor, packListPrice } from './crosssell'
import type { T } from './i18n'
import { insuranceName } from './names'
import { devicePrice, installment, INSTALLMENT_MONTHS, insurancePrice, isEligiblePlan } from './pricing'
import type { Product } from './types'

/**
 * Questions fréquentes propres à chaque produit, générées depuis le catalogue.
 * Elles servent les visiteurs et le référencement par les moteurs génératifs
 * (GEO) : réponses courtes, factuelles, avec les chiffres du produit, publiées
 * aussi en données structurées schema.org FAQPage.
 */

export type QA = { question: string; answer: string }

const spec = (product: Product, ...labels: string[]) => product.specs.find((s) => labels.includes(s.label))?.value

export function productFaq(product: Product, products: Product[], { t, fp }: T): QA[] {
  const plans = products.filter((p) => p.kind === 'plan')
  const insurances = products.filter((p) => p.kind === 'insurance')

  if (product.kind === 'phone') {
    const eligible = plans.filter((p) => isEligiblePlan(product, p))
    const best = [...eligible].sort((a, b) => (b.subsidy ?? 0) - (a.subsidy ?? 0))[0]
    const pack = packFor(products, product)
    const accessories = compatibleAccessories(products, [product]).slice(0, 3)
    const cheapestInsurance = insurances.length ? Math.min(...insurances.map((i) => insurancePrice(i, product.variants[0]))) : 0
    return [
      {
        question: t(`Combien coûte le ${product.title} avec un forfait ?`, `How much is the ${product.title} with a plan?`),
        answer: best
          ? t(
              `${fp(product.price)} sans forfait, et dès ${fp(devicePrice(product, product.variants[0], best))} avec le ${best.title} (engagement 24 mois). Le reste peut se payer en ${INSTALLMENT_MONTHS} fois sans frais.`,
              `${fp(product.price)} without a plan, and from ${fp(devicePrice(product, product.variants[0], best))} with the ${best.title} (24-month commitment). The rest can be paid in ${INSTALLMENT_MONTHS} interest-free instalments.`,
            )
          : t(`${fp(product.price)}, payable en ${INSTALLMENT_MONTHS} fois sans frais.`, `${fp(product.price)}, payable in ${INSTALLMENT_MONTHS} interest-free instalments.`),
      },
      {
        question: t(`Peut-on payer le ${product.title} en plusieurs fois ?`, `Can I pay for the ${product.title} in instalments?`),
        answer: t(
          `Oui : ${fp(installment(product.price, 4))} en 4 fois ou ${fp(installment(product.price, 12))} en 12 fois avec Klarna ou PayPal, ou ${fp(installment(product.price))} par mois en ${INSTALLMENT_MONTHS} fois sans frais, accessoires compris.`,
          `Yes: ${fp(installment(product.price, 4))} in 4 instalments or ${fp(installment(product.price, 12))} in 12 with Klarna or PayPal, or ${fp(installment(product.price))} a month over ${INSTALLMENT_MONTHS} months interest-free, accessories included.`,
        ),
      },
      {
        question: t(`Le ${product.title} est-il compatible 5G et eSIM ?`, `Does the ${product.title} support 5G and eSIM?`),
        answer: t(
          `Réseau : ${spec(product, 'Réseau', 'Network') ?? '5G'}. Avec un forfait Orange Abrodia, l’eSIM est activée en 10 minutes.`,
          `Network: ${spec(product, 'Réseau', 'Network') ?? '5G'}. With an Orange Abrodia plan, the eSIM is activated in 10 minutes.`,
        ),
      },
      {
        question: t(`Quels accessoires vont avec le ${product.title} ?`, `Which accessories work with the ${product.title}?`),
        answer: t(
          `${pack ? `Le ${pack.title} (${fp(pack.price)} au lieu de ${fp(packListPrice(products, pack))}), ` : ''}${accessories.map((a) => a.title).join(', ')}. Seuls les accessoires compatibles sont proposés.`,
          `${pack ? `The ${pack.title} (${fp(pack.price)} instead of ${fp(packListPrice(products, pack))}), ` : ''}${accessories.map((a) => a.title).join(', ')}. Only compatible accessories are suggested.`,
        ),
      },
      {
        question: t(`Comment assurer le ${product.title} ?`, `How can I insure the ${product.title}?`),
        answer: t(
          `Choisissez l’assurance sur cette page ou dans le panier, dès ${fp(cheapestInsurance)} par mois, prix fixé pour ce téléphone. Vous pouvez aussi l’ajouter dans les 30 jours après la livraison.`,
          `Choose insurance on this page or in your basket, from ${fp(cheapestInsurance)} a month, priced for this phone. You can also add it within 30 days of delivery.`,
        ),
      },
      {
        question: t('Puis-je faire reprendre mon ancien téléphone ?', 'Can I trade in my old phone?'),
        answer: t(
          'Oui. Répondez à quatre questions sur cette page pour connaître l’estimation, puis envoyez l’ancien téléphone : le montant est versé par virement après contrôle.',
          'Yes. Answer four questions on this page to get an estimate, then send your old phone: the amount is paid by bank transfer after inspection.',
        ),
      },
    ]
  }

  if (product.kind === 'plan') {
    const europe = spec(product, 'Europe et DOM', 'Europe', 'Monde', 'World')
    const subsidy = product.subsidy ?? 0
    return [
      {
        question: t(`Le ${product.title} est-il sans engagement ?`, `Is the ${product.title} commitment-free?`),
        answer: t(
          `Oui, il est sans engagement. Un engagement de ${product.planFor === 'data' ? 12 : 24} mois ne s’applique que si vous prenez un appareil remisé avec le forfait.`,
          `Yes, there is no commitment. A ${product.planFor === 'data' ? 12 : 24}-month commitment only applies if you take a discounted device with the plan.`,
        ),
      },
      {
        question: t(`Combien de data inclut le ${product.title} ?`, `How much data does the ${product.title} include?`),
        answer: t(
          `${product.data} en ${product.network}${europe ? `, dont ${europe} utilisables à l’étranger` : ''}, pour ${fp(product.price)} par mois.`,
          `${product.data} on ${product.network}${europe ? `, including ${europe} usable abroad` : ''}, for ${fp(product.price)} a month.`,
        ),
      },
      ...(product.planFor === 'phone'
        ? [
            {
              question: t(`Quelle remise sur un téléphone avec le ${product.title} ?`, `What phone discount comes with the ${product.title}?`),
              answer: subsidy
                ? t(
                    `Jusqu’à ${fp(subsidy)} de remise sur un téléphone, avec un engagement de 24 mois sur le forfait. Le reste se paie en ${INSTALLMENT_MONTHS} fois sans frais.`,
                    `Up to ${fp(subsidy)} off a phone, with a 24-month commitment on the plan. The rest can be paid in ${INSTALLMENT_MONTHS} interest-free instalments.`,
                  )
                : t(
                    'Ce forfait ne donne pas de remise sur un téléphone. Les forfaits Essentiel, Max et Illimité donnent de 100 à 300 € de remise.',
                    'This plan does not include a phone discount. The Essential, Max and Unlimited Plans give €100 to €300 off.',
                  ),
            },
          ]
        : []),
      {
        question: t('Puis-je garder mon numéro ?', 'Can I keep my number?'),
        answer: t(
          'Oui, saisissez votre code de portabilité pendant la commande. Le transfert prend trois jours ouvrés et résilie votre ancien forfait.',
          'Yes, enter your number transfer code during checkout. The transfer takes three working days and cancels your old plan.',
        ),
      },
      {
        question: t('Puis-je changer de forfait plus tard ?', 'Can I change plans later?'),
        answer: t(
          'Oui, à tout moment depuis votre espace client, sans frais. Le nouveau prix s’applique au mois suivant.',
          'Yes, any time from your account, at no cost. The new price applies from the following month.',
        ),
      },
    ]
  }

  if (product.kind === 'accessory') {
    const devices = products.filter((p) => (p.kind === 'phone' || p.kind === 'iot') && isCompatible(product, p))
    const universal = product.compatibleWith?.includes('*')
    const contents = (product.bundle ?? []).map((h) => products.find((p) => p.handle === h)?.title).filter(Boolean)
    return [
      {
        question: t(`Avec quels appareils ${product.title} est-il compatible ?`, `Which devices is the ${product.title} compatible with?`),
        answer: universal
          ? t('Avec tous les téléphones Bluetooth.', 'With every Bluetooth phone.')
          : t(`Avec ${devices.map((d) => d.title).join(', ')}.`, `With ${devices.map((d) => d.title).join(', ')}.`),
      },
      ...(contents.length
        ? [
            {
              question: t('Que contient le pack ?', 'What is in the pack?'),
              answer: t(
                `${contents.join(', ')}, pour ${fp(product.price)} au lieu de ${fp(packListPrice(products, product))} achetés séparément.`,
                `${contents.join(', ')}, for ${fp(product.price)} instead of ${fp(packListPrice(products, product))} bought separately.`,
              ),
            },
          ]
        : []),
      {
        question: t('Puis-je le payer avec mon téléphone en plusieurs fois ?', 'Can I pay for it in instalments with my phone?'),
        answer: t(
          `Oui, ajouté avec un téléphone, il entre dans le paiement en ${INSTALLMENT_MONTHS} fois sans frais de tout le panier.`,
          `Yes, when bought with a phone it is included in the ${INSTALLMENT_MONTHS} interest-free instalments on the whole basket.`,
        ),
      },
      {
        question: t('Quels sont les délais de livraison et de retour ?', 'What are the delivery and return times?'),
        answer: t('Livraison offerte en 48 h, ou demain en express pour 4,90 €. Retour gratuit sous 14 jours.', 'Free delivery in 48 hours, or tomorrow by express for €4.90. Free returns within 14 days.'),
      },
    ]
  }

  if (product.kind === 'iot') {
    const plan = plans.find((p) => product.compatiblePlans?.includes(p.handle))
    return [
      {
        question: t(`Faut-il un forfait pour ${product.title} ?`, `Do I need a plan for the ${product.title}?`),
        answer: plan
          ? t(
              `Non, mais avec l’${plan.title} à ${fp(plan.price)} par mois, l’appareil passe de ${fp(product.price)} à ${fp(devicePrice(product, product.variants[0], plan))}.`,
              `No, but with the ${plan.title} at ${fp(plan.price)} a month, the device drops from ${fp(product.price)} to ${fp(devicePrice(product, product.variants[0], plan))}.`,
            )
          : t('Non, il fonctionne en Bluetooth avec votre téléphone, sans forfait.', 'No, it works over Bluetooth with your phone, without a plan.'),
      },
      {
        question: t('Puis-je le prendre sans changer de téléphone ?', 'Can I get it without changing phone?'),
        answer: t('Oui, il s’ajoute à votre ligne actuelle, avec ou sans option.', 'Yes, it is added to your current line, with or without the option.'),
      },
      {
        question: t('Peut-on le payer en plusieurs fois ?', 'Can I pay in instalments?'),
        answer: t(
          `Oui, ${fp(installment(product.price, 4))} en 4 fois avec Klarna ou PayPal, ou en ${INSTALLMENT_MONTHS} fois sans frais.`,
          `Yes, ${fp(installment(product.price, 4))} in 4 instalments with Klarna or PayPal, or in ${INSTALLMENT_MONTHS} interest-free instalments.`,
        ),
      },
    ]
  }

  // Assurances
  return insurances.map((insurance) => ({
    question: t(`Que couvre l’assurance ${insuranceName(insurance)} ?`, `What does ${insuranceName(insurance)} insurance cover?`),
    answer: `${insurance.description} ${t('À partir de', 'From')} ${fp(insurance.tiers?.[0]?.price ?? insurance.price)}${t('/mois', '/month')}.`,
  }))
}

/** Questions générales de la page assurance */
export function insuranceFaq({ t }: T): QA[] {
  return [
    {
      question: t('Quand puis-je souscrire l’assurance mobile ?', 'When can I take out mobile insurance?'),
      answer: t(
        'Au moment de choisir votre téléphone, dans le panier, ou dans les 30 jours après la livraison depuis votre espace client.',
        'When you choose your phone, in your basket, or within 30 days of delivery from your account.',
      ),
    },
    {
      question: t('Comment le prix est-il fixé ?', 'How is the price set?'),
      answer: t(
        'Le prix dépend uniquement de la valeur du téléphone assuré : il est affiché directement, sans palier à choisir.',
        'The price depends only on the value of the insured phone: it is shown directly, with no tier to choose.',
      ),
    },
    {
      question: t('Puis-je résilier ?', 'Can I cancel?'),
      answer: t('Oui, chaque mois après les 12 premiers mois, sans frais.', 'Yes, any month after the first 12 months, at no cost.'),
    },
    {
      question: t('Que se passe-t-il en cas de vol ?', 'What happens if my phone is stolen?'),
      answer: t(
        'Avec la formule Casse + Vol, déclarez le vol en ligne : un téléphone de remplacement est livré en 24 heures, après paiement de la franchise.',
        'With Damage + Theft, report the theft online: a replacement phone is delivered within 24 hours, once the excess is paid.',
      ),
    },
  ]
}

