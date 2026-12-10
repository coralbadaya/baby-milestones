/** Printed copies of the baby book. Prices are shown on Family and on the Plus page. */
export const PRINT_TIERS = [
  {
    id: 'softcover',
    title: 'Softcover',
    detail: '20 pages · matte',
    priceLabel: 'From ₹2,400',
  },
  {
    id: 'hardcover',
    title: 'Linen hardcover',
    detail: '24 pages · foil title · sealed letter page',
    priceLabel: 'From ₹4,100',
    featured: true,
  },
];

/** "Softcover from ₹2,400. Linen hardcover from ₹4,100." */
export function printTiersLine(tiers = PRINT_TIERS) {
  return tiers
    .map((tier) => `${tier.title} ${tier.priceLabel.charAt(0).toLowerCase()}${tier.priceLabel.slice(1)}.`)
    .join(' ');
}

export default PRINT_TIERS;
