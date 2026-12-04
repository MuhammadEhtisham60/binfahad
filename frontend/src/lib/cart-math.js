import { site } from "@/config/site";

export function deliveryFor(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= site.delivery.freeAbove ? 0 : site.delivery.charge;
}

export function totals(items) {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const delivery = deliveryFor(subtotal);
  return { subtotal, delivery, total: subtotal + delivery };
}
