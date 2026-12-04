import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { seedCategories, seedProducts } from "./seed-data";
import { site } from "@/config/site";

const isServerless = Boolean(process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DB_PATH = process.env.DB_PATH || (isServerless ? "/tmp/fa.db" : path.join(process.cwd(), "data", "fa.db"));

const schema = `
CREATE TABLE IF NOT EXISTS categories(
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  description TEXT DEFAULT '', image TEXT DEFAULT '', sort_order INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE NOT NULL, sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL, category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  quality TEXT DEFAULT '', description TEXT DEFAULT '', composition TEXT DEFAULT '', length TEXT DEFAULT '',
  price INTEGER NOT NULL, compare_price INTEGER DEFAULT 0, stock INTEGER DEFAULT 0,
  featured INTEGER DEFAULT 0, bestseller INTEGER DEFAULT 0,
  images TEXT DEFAULT '[]', colors TEXT DEFAULT '[]', demo INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS customers(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT UNIQUE NOT NULL,
  whatsapp TEXT DEFAULT '', address TEXT DEFAULT '', city TEXT DEFAULT '', postal TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS orders(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT UNIQUE NOT NULL,
  customer_id INTEGER NOT NULL REFERENCES customers(id), status TEXT NOT NULL DEFAULT 'pending',
  subtotal INTEGER NOT NULL, delivery INTEGER NOT NULL, total INTEGER NOT NULL, notes TEXT DEFAULT '',
  address TEXT DEFAULT '', city TEXT DEFAULT '', postal TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS order_items(
  id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER, name TEXT NOT NULL, quality TEXT DEFAULT '', color TEXT DEFAULT '',
  qty INTEGER NOT NULL, price INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS newsletter(
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS admins(
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
`;

function init() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("busy_timeout = 5000");
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(schema);

  if (db.prepare("SELECT COUNT(*) c FROM categories").get().c === 0) {
    const insCat = db.prepare("INSERT OR IGNORE INTO categories(slug,name,description,image,sort_order) VALUES(?,?,?,?,?)");
    seedCategories.forEach((c, i) => insCat.run(c.slug, c.name, c.description, c.image, i));
    const insP = db.prepare(
      `INSERT OR IGNORE INTO products(slug,sku,name,category_id,quality,description,composition,length,price,compare_price,stock,featured,bestseller,images,colors,demo)
       VALUES(?,?,?,(SELECT id FROM categories WHERE slug=?),?,?,?,?,?,?,?,?,?,?,?,1)`
    );
    seedProducts.forEach((p) =>
      insP.run(p.slug, p.sku, p.name, p.category, p.quality, p.description, p.composition, p.length, p.price, p.compare || 0, p.stock, p.featured ? 1 : 0, p.bestseller ? 1 : 0, JSON.stringify(p.images), JSON.stringify(p.colors))
    );
  }

  const email = site.adminEmail.toLowerCase();
  const pass = site.adminPassword;
  if (pass && !db.prepare("SELECT 1 FROM admins WHERE email=?").get(email)) {
    db.prepare("INSERT OR IGNORE INTO admins(email,password_hash) VALUES(?,?)").run(email, bcrypt.hashSync(pass, 12));
  }
  return db;
}

const g = globalThis;
export const db = g.__faDb || (g.__faDb = init());
