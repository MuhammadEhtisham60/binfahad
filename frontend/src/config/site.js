// Central brand + contact configuration. Change values here only.
export const site = {
  name: "BinFahad Fabric's",
  tagline: "Woven for Distinction. Designed for Elegance.",
  description:
    "BinFahad Fabric's – premium men's unstitched fabrics in Boski, Cotton, Khaddar and Wash & Wear. Refined textures for the modern gentleman.",
  url: "https://binfahad.netlify.app",
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "https://binfahad-backend.vercel.app/api/v1",
  authSecret: "binfahad-fabrics-jwt-secret-key-2026-0123456789",
  adminEmail: "admin@fafabrics.pk",
  adminPassword: "FAFabrics@2026",
  announcement: "Discover the Art of Premium Men's Fabrics",
  currency: "PKR",
  whatsapp: {
    local: "03431790676",
    international: "+923431790676",
    waNumber: "923431790676", // digits only for wa.me
    url: "https://wa.me/923431790676",
  },
  email: "info@fafabrics.pk",
  address: "Pakistan",
  social: {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
    tiktok: "https://tiktok.com/",
  },
  delivery: { charge: 250, freeAbove: 10000 }, // PKR
  statuses: ["pending", "confirmed", "processing", "dispatched", "delivered", "cancelled"],
};
