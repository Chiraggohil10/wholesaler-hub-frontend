// Integer paise is the single source of truth for every quote.
export function unitRate(variant, qty) {
  let rate = Math.round(variant.price * 100);
  for (const tier of [...(variant.tiers || [])].sort(
    (a, b) => a.minQty - b.minQty,
  )) {
    if (qty >= tier.minQty) rate = Math.round(tier.price * 100);
  }
  return rate;
}
export function minOrderPaise(settings) {
  return Math.round((settings.presentation?.minimumOrderValue || 0) * 100);
}
export function validQuantity(product, qty) {
  const minimum = product.minimumQuantity || 1,
    step = product.quantityStep || 1;
  return (
    Number.isInteger(qty) &&
    qty >= minimum &&
    qty <= 10000 &&
    (qty - minimum) % step === 0
  );
}
