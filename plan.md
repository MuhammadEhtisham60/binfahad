# FA Fabric's – E-Commerce, ERP & Inventory Management Architecture Plan

## 1. Directory Separation
- **Frontend (Next.js App Router, JS, Tailwind v4, GSAP, Lenis, Redux Toolkit / RTK Query):** `d:\product\FA_Fabrics\` (preserves all existing luxury components, hero slider, founder section, GSAP/Lenis animations, and palette).
- **Backend (Python Django 5 + DRF + PostgreSQL + AWS S3):** `d:\product\FA_Fabrics\backend\`

## 2. Database Design (PostgreSQL, Normalized, Decimal Monetary Fields)
All monetary fields use `DecimalField(max_digits=14, decimal_places=2)`. Atomic DB transactions (`transaction.atomic()`) guard all stock & ledger operations.

### Django Apps inside `backend/apps/`:
1. **`accounts`**:
   - `Role` (name, slug, description, permissions JSON list, is_system) — 8 pre-seeded roles: Super Admin, Admin, Sales Manager, Purchase Manager, Inventory Manager, Accountant, Order Manager, Staff + Super Admin can create unlimited custom roles.
   - `User` (AbstractBaseUser + PermissionsMixin): supports separate `is_staff_member` (ERP staff with `role` FK) and customer accounts, phone, whatsapp, active status.
   - `Customer` (user nullable FK for guest/registered, name, email, phone unique, whatsapp, city, address, balance Decimal).
   - `CustomerAddress` (customer FK, label, address, city, postal_code, is_default).
   - `WishlistItem` (customer FK, product FK, unique together).
   - `AuditLog` (actor FK, module, action, target_type, target_id, details JSON, ip_address, created_at).
2. **`catalog`**:
   - `Collection` (name, slug, description, image, is_active, sort_order) — seeded with 10 initial collections (Boski, Cotton, Khaddar, Wash & Wear, Premium Boski, Summer Collection, Winter Collection, Classic Collection, Executive Collection, Luxury Collection), unlimited dynamic creation.
   - `Category` (name, slug, description, image, is_active, sort_order) — dynamic fabric types.
   - `Color` (name, hex_code).
   - `Product` (name, slug, sku unique, category FK, collection FK, variety, description, composition, quality, length, purchase_price, sale_price, discount_price, wholesale_price, avg_cost Decimal, stock_qty, reserved_qty, min_stock_alert, is_featured, is_bestseller, is_new_arrival, is_active).
   - `ProductVariant` (product FK, sku unique, color FK, length, purchase_price, sale_price, stock_qty, reserved_qty).
   - `ProductImage` (product FK, image/url, alt_text, is_primary, sort_order).
3. **`inventory`**:
   - `StockLedger` (permanent append-only ledger: transaction_date, product FK, variant nullable FK, transaction_type [purchase, sale, customer_return, supplier_return, adjustment, damaged, opening], reference_no, stock_in, stock_out, balance_after, unit_cost, notes, created_by FK).
   - `StockAdjustment` (reference_no, product FK, variant nullable FK, adjustment_type [increase, decrease, damaged], quantity, unit_cost, reason, created_by FK).
   - Weighted Average Costing recalculated on every purchase/stock-in.
4. **`purchasing`**:
   - `Supplier` (name, business_name, contact_person, phone, whatsapp, email, address, city, opening_balance, current_balance, notes).
   - `Purchase` (purchase_no auto-generated, purchase_date, supplier FK, subtotal, discount, additional_charges, total_amount, paid_amount, payment_method [cash, bank_transfer, online, credit, partial], payment_status [paid, partial, unpaid], status [posted, cancelled, returned], notes, created_by FK).
   - `PurchaseItem` (purchase FK, product FK, variant nullable FK, color_name, quantity, unit, purchase_rate, line_total).
   - `PurchasePayment` (reference_no, purchase nullable FK, supplier FK, amount, payment_method, payment_date, notes, created_by FK).
5. **`sales`**:
   - `Order` (order_no auto-generated, source [website, whatsapp, manual, other], customer FK, customer_name, phone, whatsapp, address, city, postal_code, subtotal, discount, delivery_charges, tax, total_amount, paid_amount, payment_method [cod, card, bank_transfer, cash, other], payment_status [pending, paid, partial, failed, refunded], status [pending, confirmed, processing, packed, dispatched, delivered, cancelled, returned], stock_reserved bool, stock_deducted bool, notes, internal_notes, timeline JSON, created_by nullable FK).
   - `OrderItem` (order FK, product FK, variant nullable FK, product_name, variety, color_name, quantity, unit_price, cost_price, line_total).
   - `DirectSale` (invoice_no auto-generated, sale_date, customer nullable FK, customer_name, subtotal, discount, delivery_charges, tax, total_amount, paid_amount, cost_total, profit, payment_method, payment_status, notes, created_by FK) + `DirectSaleItem`.
   - `PaymentTransaction` (reference_no, order nullable FK, sale nullable FK, gateway [cod, payfast_pk, jazzcash, safepay, manual], gateway_ref, amount, currency, status [initiated, pending, verified, failed, refunded], raw_payload JSON, verified_at).
   - `ReturnExchange` (reference_no, order nullable FK, sale nullable FK, customer FK, return_type [return, exchange], reason [damaged, incorrect, customer_request, other], status [pending, approved, completed, rejected], restock_condition [resellable, damaged], refund_amount, notes, items JSON).
   - `Expense` (reference_no, expense_date, category, title, amount, payment_method, notes, created_by FK).
6. **`comms`**:
   - `WhatsAppMessage` (wa_message_id, phone, customer_name, customer nullable FK, message_body, parsed_payload JSON, status [inquiry, manual_review, converted, confirmed, rejected], linked_order nullable FK, internal_notes, received_at).
   - `Notification` (title, message, category, link, is_read, created_at).

## 3. Core REST API Endpoints (`/api/v1/`)
- **Auth & RBAC**: `/auth/login/`, `/auth/register/`, `/auth/refresh/`, `/auth/me/`, `/auth/password-reset/`, `/rbac/roles/`, `/rbac/users/`, `/rbac/audit-logs/`
- **Catalog**: `/collections/`, `/categories/`, `/colors/`, `/products/` (with full DB filtering: collection, category, availability, min_price, max_price, color, quality, length, discounted, search, sort, pagination), `/products/<slug>/`
- **Customer Portal**: `/customers/`, `/customers/me/addresses/`, `/customers/me/orders/`, `/customers/me/wishlist/`
- **Purchasing**: `/suppliers/`, `/purchases/`, `/purchases/<id>/reverse/`, `/purchase-payments/`
- **Inventory**: `/inventory/summary/`, `/inventory/ledger/`, `/inventory/adjustments/`
- **Sales & Orders**: `/orders/` (public checkout + staff list), `/orders/<id>/status/`, `/orders/<id>/payment/`, `/sales/` (direct POS/shop sales), `/returns/`, `/expenses/`
- **Payments**: `/payments/initiate/`, `/payments/webhook/<gateway>/` (HMAC signature verified), `/payments/transactions/`
- **WhatsApp Cloud API**: `/whatsapp/webhook/` (GET verification + POST HMAC-SHA256 signature verification, order parser + manual-review fallback), `/whatsapp/inbox/`, `/whatsapp/inbox/<id>/convert/`
- **Analytics & Reports**: `/reports/dashboard/`, `/reports/sales/`, `/reports/purchases/`, `/reports/inventory/`, `/reports/financial/`, `/reports/export/?type=...&format=xlsx|pdf`
- **Notifications**: `/notifications/`, `/notifications/<id>/read/`

## 4. Workflows & Accounting Integrity
- **Purchase Posted** → atomic `StockLedger(purchase)` in + weighted average cost update + `Supplier.current_balance += unpaid` + low-stock check. Cancellation/return creates explicit reversal ledger + balance adjustment (no hard-deleting posted records).
- **Direct Sale Posted** → atomic stock validation (prevent overselling) + `StockLedger(sale)` out + COGS & Gross Profit calculation + `Customer.balance` update.
- **Website/WhatsApp Order** → `pending` (or `confirmed` reserves stock via `stock_reserved=True`); `delivered` deducts stock once (`stock_deducted=True`); `cancelled` releases reserved stock or reverses deduction without duplicates.
- **Card Payment** → backend initiates gateway session; order is marked `paid` ONLY via verified backend webhook signature, never from frontend redirect.

## 5. Frontend Integration (Next.js App Router)
- Preserves existing homepage, hero slider, founder section, About, Contact, policies, GSAP, Lenis, and luxury palette.
- Adds **Redux Toolkit + RTK Query** (`src/store/`) connected to Django `/api/v1/` (with configurable `NEXT_PUBLIC_API_URL`, graceful fallback to existing local catalog when Django isn't running).
- Upgrades `/shop` (**All Collections**) with the collapsible left-sidebar filter panel (All Collections, Availability, Price slider, Color swatches, Fabric Type, Fabric Quality, Length, Discounts/Offers) + mobile drawer + sorting + pagination + Wishlist.
- Adds Customer Account pages (`/account/login`, `/account/register`, `/account`) and multi-payment Checkout (COD, Card Payment, WhatsApp Order).
- Upgrades `/admin` into the 20-module ERP Backoffice with permission-aware sidebar, interactive charts, full CRUD tables, printable invoices, WhatsApp Inbox, Returns, Expenses, Reports (Excel/PDF export), Notifications, and Role/User Management.


---

# Phase 2: Double-Entry Accounting, Financial Accounts, Expenses, P&L & Enhanced User Management

## 1. New Django App: `backend/apps/accounting/`
Zero duplication of existing models; extends existing `purchasing`, `sales`, `inventory`, and `accounts` cleanly via additive nullable foreign keys:

### New Normalized Models (All Monetary Fields `DecimalField(max_digits=14, decimal_places=2)`)
1. `ChartOfAccount` — Double-entry chart of accounts (`code`, `name`, `category` [asset, liability, equity, revenue, cogs, expense], `is_system`, `is_active`). Auto-seeded with standard accounts (1000 Cash & Bank, 1100 Customer Receivables, 1200 Inventory Asset, 2000 Supplier Payables, 3000 Owner Opening Equity, 4000 Sales Revenue, 4100 Sales Returns, 4200 Sales Discounts, 5000 Cost of Goods Sold, 6000 Operating Expenses).
2. `FinancialAccount` — Business cash/bank/wallet accounts (`name`, `code` auto-generated, `account_type` [cash, bank, mobile_wallet, other], `account_number`, `bank_name`, `opening_balance`, `opening_balance_date`, `coa` FK, `description`, `is_active`). Current balance is NEVER manually overwritten — always calculated from `opening_balance + sum(credit/in) - sum(debit/out)` via `AccountTransaction`.
3. `AccountTransaction` — Immutable ledger for every FinancialAccount (`transaction_no` unique, `account` FK, `transaction_date`, `transaction_type` [opening_balance, money_received, money_paid, account_transfer, sale_receipt, purchase_payment, expense_payment, customer_payment, supplier_payment, refund, manual_adjustment], `direction` [in, out], `amount`, `running_balance`, `reference_type`, `reference_no`, `description`, `created_by`).
4. `AccountTransfer` — Transfers between two `FinancialAccount`s (`reference_no`, `from_account`, `to_account`, `amount`, `transfer_date`, `notes`, `status` [posted, reversed]). Never touches P&L.
5. `JournalEntry` + `JournalEntryLine` — Balanced double-entry accounting (`Total Debit == Total Credit` enforced atomically on post).
6. `ExpenseCategory` — Dynamic expense categories (11 seeded defaults + unlimited custom).
7. `OperatingExpense` — Full expense lifecycle (`expense_no` auto-generated, `expense_date`, `category` FK, `title`, `description`, `amount`, `paid_amount`, `payment_account` FK, `payment_method`, `payment_status` [paid, partial, unpaid], `status` [draft, approved, cancelled], `reference_no`, `attachment`, `notes`, `created_by`, `approved_by`). Only `approved` expenses enter P&L.
8. `ExpensePayment` — Partial/subsequent payments against `OperatingExpense` (atomic deduction from `FinancialAccount`, prevents double-deduction).
9. `PartyLedgerEntry` — Unified audit ledger for both `Customer` (receivables) and `Supplier` (payables) (`party_type`, `customer` FK, `supplier` FK, `entry_type` [opening, sale, purchase, payment, return, refund, adjustment], `reference_no`, `debit`, `credit`, `balance_after`, `payment_account` FK, `notes`).

## 2. Additive Fields on Existing Models (Zero Breaking Changes)
- `accounts.User`: `department` (CharField, blank), `profile_image` (ImageField/CharField, blank), `custom_permissions` (JSONField, default=list).
- `accounts.Customer`: `opening_balance` (DecimalField, default=0).
- `purchasing.Purchase` & `PurchasePayment`: nullable `payment_account` FK to `accounting.FinancialAccount`.
- `sales.DirectSale` & `Order`: nullable `payment_account` FK to `accounting.FinancialAccount`.

## 3. Accounting Rules Verified by Automated Test
- Opening Balances: Cash Rs. 100,000, Bank Rs. 200,000 → Journal Entry DR Cash/Bank, CR Opening Equity.
- Purchase 10 suits @ Rs. 2,000 (Rs. 10,000 Cash, Rs. 10,000 Credit) → DR Inventory 20,000, CR Cash 10,000, CR Supplier Payable 10,000. NOT an operating expense.
- Sale 3 suits @ Rs. 3,000 (Rs. 5,000 Cash, Rs. 4,000 Credit) → DR Cash 5,000, DR Receivables 4,000, CR Sales 9,000; DR COGS 6,000, CR Inventory 6,000.
- Expense Rs. 2,000 Electricity paid from Bank → DR Operating Expense 2,000, CR Bank 2,000.
- Exact expected results: Cash 95,000 | Bank 198,000 | Supplier Payable 10,000 | Customer Receivable 4,000 | Inventory 7 suits (Rs. 14,000) | COGS 6,000 | Gross Profit 3,000 | Net Profit 1,000.
