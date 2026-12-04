import { site } from "@/config/site";
import { formatPKR } from "./format";

export const waLink = (text) =>
  `https://wa.me/${site.whatsapp.waNumber}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const supportLink = () => waLink("Hello FA Fabric's, I need some help.");

export const productInquiryLink = (product, color) =>
  waLink(
    `Hello FA Fabric's, I would like to inquire about:\n\n*${product.name}*\nSKU: ${product.sku}\nQuality: ${product.quality}${
      color ? `\nColor: ${color}` : ""
    }\nPrice: ${formatPKR(product.price)}\n\nIs it available?`
  );

export function buildOrderMessage(order) {
  const lines = order.items.map(
    (i, n) =>
      `${n + 1}. *${i.name}*\n   Quality: ${i.quality}\n   Color: ${i.color || "-"}\n   Qty: ${i.qty} x ${formatPKR(i.price)} = ${formatPKR(i.qty * i.price)}`
  );
  const c = order.customer;
  return [
    `*New Order – FA Fabric's*`,
    order.orderNo ? `Order No: ${order.orderNo}` : null,
    ``,
    `*Customer*`,
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `WhatsApp: ${c.whatsapp}`,
    `Address: ${c.address}, ${c.city}${c.postal ? " " + c.postal : ""}`,
    ``,
    `*Items*`,
    ...lines,
    ``,
    `Subtotal: ${formatPKR(order.subtotal)}`,
    `Delivery: ${order.delivery === 0 ? "Free" : formatPKR(order.delivery)}`,
    `*Grand Total: ${formatPKR(order.total)}*`,
    order.notes ? `\nNotes: ${order.notes}` : null,
    ``,
    `Please confirm my order. Thank you!`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}
