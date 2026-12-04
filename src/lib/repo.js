import { db } from "./db";
import { slugify } from "./format";
import { totals } from "./cart-math";
import { site } from "@/config/site";

const parseProduct = (r) =>
  r && {
    ...r,
    featured: !!r.featured,
    bestseller: !!r.bestseller,
    demo: !!r.demo,
    images: JSON.parse(r.images || "[]"),
    colors: JSON.parse(r.colors || "[]"),
  };

const PSEL = `SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p LEFT JOIN categories c ON c.id=p.category_id`;

/* ---------------- Categories ---------------- */
export const getCategories = () =>
  db
    .prepare(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id) AS product_count FROM categories c ORDER BY sort_order, id`)
    .all();
export const getCategory = (slug) =>
  db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id) AS product_count FROM categories c WHERE slug=?`).get(slug);

function uniqueSlug(table, base, ignoreId) {
  let s = base || "item", n = 1;
  while (db.prepare(`SELECT id FROM ${table} WHERE slug=? AND id IS NOT ?`).get(s, ignoreId ?? null)) s = `${base}-${++n}`;
  return s;
}

export function saveCategory(data, id) {
  const slug = uniqueSlug("categories", slugify(data.slug || data.name), id);
  if (id) {
    db.prepare("UPDATE categories SET slug=?,name=?,description=?,image=?,sort_order=? WHERE id=?").run(slug, data.name, data.description || "", data.image || "", Number(data.sort_order) || 0, id);
    return id;
  }
  const max = db.prepare("SELECT COALESCE(MAX(sort_order),0)+1 m FROM categories").get().m;
  return db.prepare("INSERT INTO categories(slug,name,description,image,sort_order) VALUES(?,?,?,?,?)").run(slug, data.name, data.description || "", data.image || "", max).lastInsertRowid;
}
export const deleteCategory = (id) => db.prepare("DELETE FROM categories WHERE id=?").run(id);

/* ---------------- Products ---------------- */
export function getProducts({ category, q, sort, featured, bestseller, limit, minPrice, maxPrice, inStock } = {}) {
  const where = [], args = [];
  if (category) { where.push("c.slug=?"); args.push(category); }
  if (q) { where.push("(p.name LIKE ? OR p.sku LIKE ? OR p.quality LIKE ?)"); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (featured) where.push("p.featured=1");
  if (bestseller) where.push("p.bestseller=1");
  if (inStock) where.push("p.stock>0");
  if (minPrice) { where.push("p.price>=?"); args.push(Number(minPrice)); }
  if (maxPrice) { where.push("p.price<=?"); args.push(Number(maxPrice)); }
  const order =
    { "price-asc": "p.price ASC", "price-desc": "p.price DESC", "name-asc": "p.name ASC", newest: "p.id DESC" }[sort] || "p.id DESC";
  const sql = `${PSEL} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order} ${limit ? "LIMIT " + Number(limit) : ""}`;
  return db.prepare(sql).all(...args).map(parseProduct);
}
export const getProduct = (slug) => parseProduct(db.prepare(`${PSEL} WHERE p.slug=?`).get(slug));
export const getProductById = (id) => parseProduct(db.prepare(`${PSEL} WHERE p.id=?`).get(id));
export const getRelated = (p, n = 4) =>
  db.prepare(`${PSEL} WHERE p.category_id=? AND p.id!=? ORDER BY RANDOM() LIMIT ?`).all(p.category_id, p.id, n).map(parseProduct);

export function validateProduct(d) {
  const e = {};
  if (!d.name?.trim()) e.name = "Name is required";
  if (!d.sku?.trim()) e.sku = "SKU is required";
  if (!(Number(d.price) > 0)) e.price = "Price must be greater than 0";
  if (!(Number(d.stock) >= 0)) e.stock = "Stock cannot be negative";
  if (!d.category_id) e.category_id = "Select a category";
  return e;
}

export function saveProduct(d, id) {
  const slug = uniqueSlug("products", slugify(d.slug || d.name), id);
  const vals = [
    slug, d.sku.trim(), d.name.trim(), Number(d.category_id), d.quality || "", d.description || "", d.composition || "", d.length || "",
    Math.round(Number(d.price)), Math.round(Number(d.compare_price) || 0), Math.floor(Number(d.stock) || 0),
    d.featured ? 1 : 0, d.bestseller ? 1 : 0, JSON.stringify(d.images || []), JSON.stringify(d.colors || []),
  ];
  if (id) {
    db.prepare(`UPDATE products SET slug=?,sku=?,name=?,category_id=?,quality=?,description=?,composition=?,length=?,price=?,compare_price=?,stock=?,featured=?,bestseller=?,images=?,colors=?,demo=0 WHERE id=?`).run(...vals, id);
    return id;
  }
  return db.prepare(`INSERT INTO products(slug,sku,name,category_id,quality,description,composition,length,price,compare_price,stock,featured,bestseller,images,colors) VALUES(${vals.map(() => "?").join(",")})`).run(...vals).lastInsertRowid;
}
export const deleteProduct = (id) => db.prepare("DELETE FROM products WHERE id=?").run(id);

/* ---------------- Orders & customers ---------------- */
export function createOrder({ customer, items, notes }) {
  const tx = db.transaction(() => {
    const clean = [];
    for (const it of items) {
      const p = getProductById(Number(it.id));
      if (!p) throw new Error(`A product in your cart is no longer available.`);
      const qty = Math.max(1, Math.min(50, Math.floor(Number(it.qty) || 1)));
      if (p.stock < qty) throw new Error(`"${p.name}" has only ${p.stock} in stock.`);
      clean.push({ product_id: p.id, name: p.name, quality: p.quality, color: it.color || "", qty, price: p.price });
    }
    if (!clean.length) throw new Error("Your cart is empty.");
    const t = totals(clean);
    const whatsapp = String(customer.whatsapp || customer.phone || "").replace(/[\s-]/g, "");
    const existing = db.prepare("SELECT id FROM customers WHERE phone=?").get(whatsapp);
    let cid;
    if (existing) {
      cid = existing.id;
      db.prepare("UPDATE customers SET name=?,whatsapp=?,address=?,city=?,postal=? WHERE id=?").run(customer.name.trim(), whatsapp, customer.address.trim(), customer.city.trim(), customer.postal || "", cid);
    } else {
      cid = db.prepare("INSERT INTO customers(name,phone,whatsapp,address,city,postal) VALUES(?,?,?,?,?,?)").run(customer.name.trim(), whatsapp, whatsapp, customer.address.trim(), customer.city.trim(), customer.postal || "").lastInsertRowid;
    }
    const orderNo = `FA-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
    const oid = db.prepare("INSERT INTO orders(order_no,customer_id,subtotal,delivery,total,notes,address,city,postal) VALUES(?,?,?,?,?,?,?,?,?)").run(orderNo, cid, t.subtotal, t.delivery, t.total, notes || "", customer.address.trim(), customer.city.trim(), customer.postal || "").lastInsertRowid;
    const ins = db.prepare("INSERT INTO order_items(order_id,product_id,name,quality,color,qty,price) VALUES(?,?,?,?,?,?,?)");
    clean.forEach((c) => ins.run(oid, c.product_id, c.name, c.quality, c.color, c.qty, c.price));
    return { orderNo, ...t, items: clean };
  });
  return tx();
}

const ORDER_SEL = `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.whatsapp AS customer_whatsapp FROM orders o JOIN customers c ON c.id=o.customer_id`;
export const getOrders = (status) =>
  status ? db.prepare(`${ORDER_SEL} WHERE o.status=? ORDER BY o.id DESC`).all(status) : db.prepare(`${ORDER_SEL} ORDER BY o.id DESC`).all();
export function getOrder(id) {
  const o = db.prepare(`${ORDER_SEL} WHERE o.id=?`).get(id);
  if (!o) return null;
  o.items = db.prepare("SELECT * FROM order_items WHERE order_id=?").all(id);
  return o;
}

// Stock is deducted when an order becomes Confirmed (and restored if a confirmed order is later cancelled).
const DEDUCTED = ["confirmed", "processing", "dispatched", "delivered"];
export function updateOrderStatus(id, status) {
  if (!site.statuses.includes(status)) throw new Error("Invalid status");
  db.transaction(() => {
    const o = getOrder(id);
    if (!o) throw new Error("Order not found");
    const was = DEDUCTED.includes(o.status), will = DEDUCTED.includes(status);
    if (!was && will) o.items.forEach((i) => i.product_id && db.prepare("UPDATE products SET stock=MAX(0,stock-?) WHERE id=?").run(i.qty, i.product_id));
    if (was && !will) o.items.forEach((i) => i.product_id && db.prepare("UPDATE products SET stock=stock+? WHERE id=?").run(i.qty, i.product_id));
    db.prepare("UPDATE orders SET status=? WHERE id=?").run(status, id);
  })();
}

export const getCustomers = () =>
  db.prepare(`SELECT c.*, COUNT(o.id) AS order_count, COALESCE(SUM(CASE WHEN o.status!='cancelled' THEN o.total END),0) AS spent FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY c.id DESC`).all();
export const getCustomer = (id) => {
  const c = db.prepare("SELECT * FROM customers WHERE id=?").get(id);
  if (!c) return null;
  c.orders = db.prepare("SELECT * FROM orders WHERE customer_id=? ORDER BY id DESC").all(id);
  return c;
};

export function getStats() {
  const n = (sql) => db.prepare(sql).get().n;
  return {
    products: n("SELECT COUNT(*) n FROM products"),
    orders: n("SELECT COUNT(*) n FROM orders"),
    pending: n("SELECT COUNT(*) n FROM orders WHERE status='pending'"),
    completed: n("SELECT COUNT(*) n FROM orders WHERE status='delivered'"),
    sales: n("SELECT COALESCE(SUM(total),0) n FROM orders WHERE status='delivered'"),
    customers: n("SELECT COUNT(*) n FROM customers"),
    recent: getOrders().slice(0, 6),
  };
}

export function addSubscriber(email) {
  const r = db.prepare("INSERT OR IGNORE INTO newsletter(email) VALUES(?)").run(email.trim().toLowerCase());
  return r.changes > 0;
}
export const getSubscribers = () => db.prepare("SELECT * FROM newsletter ORDER BY id DESC").all();
