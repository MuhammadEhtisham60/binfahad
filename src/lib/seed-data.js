// Demo catalogue. Replace through the admin dashboard with real inventory.
export const seedCategories = [
  { slug: "boski", name: "Boski", image: "/images/categories/boski.jpg",
    description: "Luxuriously smooth, silk-like Boski with a lustrous drape – the signature fabric for formal and festive occasions." },
  { slug: "cotton", name: "Cotton", image: "/images/categories/cotton-white.jpg",
    description: "Breathable, refined cotton with a crisp hand – effortless comfort for everyday elegance." },
  { slug: "khaddar", name: "Khaddar", image: "/images/categories/khaddar.jpg",
    description: "Richly textured Khaddar woven for warmth and character – a winter classic for the discerning gentleman." },
  { slug: "wash-and-wear", name: "Wash & Wear", image: "/images/categories/wash-and-wear.jpg",
    description: "Smooth, durable Wash & Wear fabrics that stay sharp wash after wash with minimal care." },
];

const C = (name, hex) => ({ name, hex });
const colors = {
  neutral: [C("Off White", "#f2f4f3"), C("Taupe", "#a9927d"), C("Black", "#0a0908")],
  dark: [C("Charcoal", "#36454f"), C("Black", "#0a0908"), C("Bordeaux", "#49111c")],
  earth: [C("Stone Brown", "#5e503f"), C("Sand", "#c9b79c"), C("Olive", "#5b5b3a")],
  cool: [C("Navy", "#1c2541"), C("Grey", "#7b7f85"), C("Ivory", "#efe9dc")],
};

const desc = (kind) =>
  `A demo listing for our ${kind} range. Carefully selected, premium unstitched fabric with a refined finish, suited for a complete shalwar kameez suit. Replace this sample content with your real product details from the admin dashboard.`;

const mk = (category, quality, items, img, comp, price, length, colorSet) =>
  items.map((n, i) => ({
    slug: `${category}-${n.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    sku: `FA-${category.slice(0, 3).toUpperCase()}-${String(100 + i)}`,
    name: n,
    category,
    quality,
    description: desc(quality),
    composition: comp,
    length: length || "4.5 meters (per suit)",
    price: price + i * 400,
    compare: i % 3 === 0 ? price + i * 400 + 800 : 0,
    stock: [24, 12, 0, 8, 30, 5][i % 6],
    featured: i < 2,
    bestseller: i < 3,
    images: [img, i % 2 === 0 ? "/images/hero/signature-packaging.jpg" : "/images/hero/bordeaux-packaging.jpg"],
    colors: colorSet[(i + 1) % colorSet.length] ? [colorSet[i % colorSet.length], colorSet[(i + 1) % colorSet.length], colorSet[(i + 2) % colorSet.length]] : colorSet,
  }));

const flat = (set) => set;

export const seedProducts = [
  ...mk("boski", "Premium Boski", ["Royal Champagne Boski", "Imperial Ivory Boski", "Midnight Noir Boski", "Heritage Taupe Boski", "Sovereign Pearl Boski"], "/images/categories/boski.jpg", "Blended polyester-viscose, silk-finish", 6200, "4.5 meters", flat(colors.neutral)),
  ...mk("cotton", "Fine Cotton", ["Pure White Cotton", "Dove Grey Cotton", "Classic Sand Cotton", "Slate Cotton", "Ivory Mercerized Cotton"], "/images/categories/cotton-white.jpg", "100% cotton", 3800, "4.5 meters", flat(colors.cool)),
  ...mk("khaddar", "Heritage Khaddar", ["Stone Brown Khaddar", "Walnut Khaddar", "Ash Khaddar", "Olive Khaddar", "Espresso Royal Khaddar"], "/images/categories/khaddar.jpg", "Cotton-blend, brushed weave", 4600, "4.5 meters", flat(colors.earth)),
  ...mk("wash-and-wear", "Premium Wash & Wear", ["Charcoal Wash & Wear", "Navy Wash & Wear", "Onyx Wash & Wear", "Bordeaux Wash & Wear", "Taupe Mist Wash & Wear"], "/images/categories/wash-and-wear.jpg", "Polyester-viscose blend", 3400, "4.5 meters", flat(colors.dark)),
];
