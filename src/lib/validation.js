const phoneRe = /^(\+?92|0)3\d{9}$/;

export const normalizePhone = (p) => String(p || "").replace(/[\s-]/g, "");

export function validateCheckout(v) {
  const e = {};
  if (!v.name || v.name.trim().length < 3) e.name = "Please enter your full name.";
  if (!phoneRe.test(normalizePhone(v.phone))) e.phone = "Enter a valid Pakistani mobile number (e.g. 03XXXXXXXXX).";
  if (!phoneRe.test(normalizePhone(v.whatsapp))) e.whatsapp = "Enter a valid WhatsApp number (e.g. 03XXXXXXXXX).";
  if (!v.address || v.address.trim().length < 10) e.address = "Please enter your complete delivery address.";
  if (!v.city || v.city.trim().length < 2) e.city = "Please enter your city.";
  if (v.postal && !/^\d{4,6}$/.test(v.postal.trim())) e.postal = "Postal code should be 4–6 digits.";
  if (v.notes && v.notes.length > 500) e.notes = "Notes must be under 500 characters.";
  return e;
}

export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim());
