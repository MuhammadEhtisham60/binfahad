# FA Fabric's – Implementation Plan

## Stack
Next.js (App Router, JS), Tailwind CSS v4, GSAP + ScrollTrigger, Lenis, lucide-react.
Backend: Next.js route handlers + **SQLite (better-sqlite3)** file DB at `data/fa.db` (auto-created and seeded).
Auth: bcryptjs password hash + signed JWT (jose) in httpOnly cookie; `middleware.js` protects `/admin/*` and `/api/admin/*`.
Uploads: saved to `public/uploads` via admin-only API.
Deployment note: SQLite + local uploads need a persistent disk (VPS/Docker/Railway volume). For serverless, swap `src/lib/db.js` for Postgres.

## Folder structure
- `src/config/` site.js (brand, WhatsApp, delivery), founder.js, nav.js
- `src/lib/` db.js, auth.js, repo (products/categories/orders/customers), whatsapp.js, format.js, validation.js
- `src/components/` layout/, home/, shop/, cart/, admin/, ui/, animation/
- `src/app/` public pages, `admin/`, `api/`
- `src/context/CartContext.js` (localStorage persisted)

## Database schema
categories(id, slug, name, description, image, sort_order)
products(id, slug, sku, name, category_id, quality, description, composition, length, price, compare_price, stock, featured, bestseller, images JSON, colors JSON, created_at)
customers(id, name, phone, whatsapp, address, city, postal, created_at) – unique by phone
orders(id, order_no, customer_id, status, subtotal, delivery, total, notes, created_at)
order_items(id, order_id, product_id, name, quality, color, qty, price)
newsletter(id, email unique, created_at)
admins(id, email, password_hash)

## Order flow
Checkout validated (client + server) -> POST /api/orders creates order with status `pending` (stock checked, not decremented until Confirmed... stock decremented on Confirmed) -> confirmation page shows order summary + "Confirm Order on WhatsApp" button (wa.me prefilled). Order is explained as *not confirmed until the customer sends the WhatsApp message*; admin moves it Pending → Confirmed → ... .

## Animation plan
Single `SmoothScroll` provider: Lenis (autoRaf false) driven by `gsap.ticker`, `lenis.on('scroll', ScrollTrigger.update)`, `lagSmoothing(0)`; disabled for reduced-motion and touch (native scroll). Reusable `Reveal`, `Parallax`, `SplitHeading` components using `gsap.context()` with cleanup.

## Testing
Build, route smoke tests, API tests for auth/CRUD/orders, cart math unit check, WhatsApp message check.
