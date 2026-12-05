from decimal import Decimal
import os
from django.core.management.base import BaseCommand
from apps.accounts.models import Role, User
from apps.catalog.models import Category, Collection, Color, Product, ProductImage
from apps.inventory.models import StockLedger, record_stock_movement
from apps.purchasing.models import Supplier
from apps.accounting.models import ChartOfAccount, DEFAULT_COA, ExpenseCategory, FinancialAccount


ROLES = [
    ("Super Admin", "super-admin", "Full unrestricted access to all ERP modules and role management.", ["*"]),
    ("Admin", "admin", "Full operational access across store, inventory, sales, purchasing, accounts, and reports.", [
        "dashboard.*", "customers.*", "suppliers.*", "collections.*", "categories.*", "products.*",
        "purchases.*", "purchase_payments.*", "inventory.*", "stock_ledger.*", "sales.*", "orders.*",
        "whatsapp_orders.*", "payments.*", "returns.*", "expenses.*", "accounts.*", "profit_loss.*",
        "reports.*", "notifications.*", "settings.*",
    ]),
    ("Sales Manager", "sales-manager", "Manages sales, orders, customers, and WhatsApp orders without viewing purchase costs.", [
        "dashboard.view", "customers.*", "sales.*", "orders.*", "whatsapp_orders.*", "returns.*",
        "products.view", "collections.view", "categories.view", "notifications.view", "reports.view",
    ]),
    ("Purchase Manager", "purchase-manager", "Manages suppliers, purchases, and purchase payments without modifying selling prices.", [
        "dashboard.view", "suppliers.*", "purchases.*", "purchase_payments.*", "products.view",
        "products.view_cost", "inventory.view", "stock_ledger.view", "notifications.view", "reports.view",
    ]),
    ("Inventory Manager", "inventory-manager", "Manages stock, adjustments, products, and stock ledger without financial settings.", [
        "dashboard.view", "collections.*", "categories.*", "products.view", "products.create", "products.update",
        "inventory.*", "stock_ledger.*", "returns.view", "notifications.view",
    ]),
    ("Accountant", "accountant", "Manages accounts, expenses, profit & loss, payments, and financial reports.", [
        "dashboard.view", "accounts.*", "expenses.*", "profit_loss.*", "payments.*", "purchase_payments.*", "reports.*",
        "orders.view", "sales.view", "purchases.view", "suppliers.view", "customers.view", "products.view_cost",
    ]),
    ("Order Manager", "order-manager", "Processes website and WhatsApp orders, returns, and customer inquiries.", [
        "dashboard.view", "orders.*", "whatsapp_orders.*", "returns.*", "customers.view",
        "products.view", "inventory.view", "notifications.*",
    ]),
    ("Staff", "staff", "Basic view-only operational access.", [
        "dashboard.view", "products.view", "orders.view", "inventory.view", "notifications.view",
    ]),
]

COLLECTIONS = [
    ("Boski", "boski", "/images/categories/boski.jpg", "Lustrous silk-finish Boski crafted for formal and festive distinction."),
    ("Cotton", "cotton", "/images/categories/cotton-white.jpg", "Breathable, crisp fine cotton for effortless everyday elegance."),
    ("Khaddar", "khaddar", "/images/categories/khaddar.jpg", "Richly textured winter Khaddar woven for warmth and heritage character."),
    ("Wash & Wear", "wash-and-wear", "/images/categories/wash-and-wear.jpg", "Smooth, durable Wash & Wear suiting with effortless drape."),
    ("Premium Boski", "premium-boski", "/images/categories/boski.jpg", "Ultra-refined signature Boski with heirloom sheen and drape."),
    ("Summer Collection", "summer-collection", "/images/categories/cotton-white.jpg", "Featherlight breathable weaves tailored for warm weather."),
    ("Winter Collection", "winter-collection", "/images/categories/khaddar.jpg", "Substantial warm weaves in stone, espresso, and charcoal tones."),
    ("Classic Collection", "classic-collection", "/images/hero/signature-packaging.jpg", "Timeless men's unstitched staples in refined neutral palettes."),
    ("Executive Collection", "executive-collection", "/images/categories/wash-and-wear.jpg", "Polished suiting fabrics designed for leadership and formal wear."),
    ("Luxury Collection", "luxury-collection", "/images/hero/bordeaux-packaging.jpg", "Our pinnacle gift-boxed textiles for occasions of distinction."),
]

CATEGORIES = [
    ("Boski", "boski", "/images/categories/boski.jpg"),
    ("Cotton", "cotton", "/images/categories/cotton-white.jpg"),
    ("Khaddar", "khaddar", "/images/categories/khaddar.jpg"),
    ("Wash & Wear", "wash-and-wear", "/images/categories/wash-and-wear.jpg"),
    ("Karandi", "karandi", "/images/categories/khaddar.jpg"),
    ("Latha", "latha", "/images/categories/cotton-white.jpg"),
]

COLORS = [
    ("Pure White", "#ffffff"), ("Off White", "#f2f4f3"), ("Champagne", "#e3d3b8"),
    ("Taupe", "#a9927d"), ("Stone Brown", "#5e503f"), ("Charcoal", "#36454f"),
    ("Black", "#0a0908"), ("Night Bordeaux", "#49111c"), ("Navy", "#1c2541"),
    ("Dove Grey", "#8d9392"), ("Olive", "#555b3e"),
]

PRODUCTS = [
    # Boski (5 suits)
    ("Royal Champagne Boski", "FA-BOS-101", "boski", "boski", "8-Pound Boski", "Signature Luxury", "Blended Silk-Finish", "4.5 meters", 4200, 6500, 5950, 24, ["Champagne", "Off White", "Black"], "/images/categories/boski.jpg", True, True, True),
    ("Imperial Ivory Boski", "FA-BOS-102", "boski", "premium-boski", "10-Pound Premium Boski", "Heirloom Grade", "Silk-Finish Boski", "4.5 meters", 5100, 7800, None, 18, ["Off White", "Champagne", "Taupe"], "/images/categories/boski.jpg", True, True, False),
    ("Midnight Noir Boski", "FA-BOS-103", "boski", "luxury-collection", "Formal Boski", "Signature Luxury", "Silk-Finish Boski", "4.5 meters", 4800, 7200, 6800, 14, ["Black", "Night Bordeaux"], "/images/hero/signature-packaging.jpg", True, False, True),
    ("Heritage Taupe Boski", "FA-BOS-104", "boski", "boski", "8-Pound Classic Boski", "Heritage Grade", "Silk-Finish Boski", "4.5 meters", 4400, 6800, None, 20, ["Taupe", "Champagne", "Stone Brown"], "/images/categories/boski.jpg", False, True, False),
    ("Sovereign Pearl Boski", "FA-BOS-105", "boski", "premium-boski", "12-Pound Royal Boski", "Heirloom Grade", "Double-Luster Boski", "4.5 meters", 5600, 8500, 7950, 12, ["Off White", "Pure White", "Champagne"], "/images/hero/bordeaux-packaging.jpg", True, False, True),

    # Cotton (5 suits)
    ("Pure White Egyptian Cotton", "FA-COT-201", "cotton", "cotton", "Fine Giza Cotton", "Premium Cotton", "100% Cotton", "4.5 meters", 2400, 3950, 3600, 35, ["Pure White", "Off White"], "/images/categories/cotton-white.jpg", True, True, True),
    ("Dove Grey Summer Cotton", "FA-COT-202", "cotton", "summer-collection", "Breezy Lawn Cotton", "Fine Cotton", "100% Combed Cotton", "4.5 meters", 2200, 3650, None, 28, ["Dove Grey", "Pure White", "Navy"], "/images/categories/cotton-white.jpg", False, True, True),
    ("Ivory Mercerized Cotton", "FA-COT-203", "cotton", "cotton", "Mercerized Cotton", "Premium Cotton", "100% Long-Staple Cotton", "4.5 meters", 2500, 4150, 3850, 30, ["Off White", "Pure White", "Champagne"], "/images/categories/cotton-white.jpg", True, False, False),
    ("Classic Sand Cotton", "FA-COT-204", "cotton", "summer-collection", "Breathable Cotton", "Fine Cotton", "100% Pure Cotton", "4.5 meters", 2300, 3800, None, 26, ["Taupe", "Off White", "Stone Brown"], "/images/categories/cotton-white.jpg", False, False, True),
    ("Slate Executive Cotton", "FA-COT-205", "cotton", "classic-collection", "Crisp Executive Cotton", "Executive Grade", "100% Compact Cotton", "4.5 meters", 2600, 4300, None, 22, ["Charcoal", "Dove Grey", "Navy"], "/images/categories/cotton-white.jpg", False, True, False),

    # Khaddar (5 suits)
    ("Stone Brown Heritage Khaddar", "FA-KHA-301", "khaddar", "khaddar", "Handloom Khaddar", "Winter Heritage", "Brushed Cotton Khaddar", "4.5 meters", 2900, 4750, 4400, 22, ["Stone Brown", "Taupe", "Olive"], "/images/categories/khaddar.jpg", True, True, False),
    ("Walnut Winter Khaddar", "FA-KHA-302", "khaddar", "winter-collection", "Heavyweight Khaddar", "Winter Heritage", "100% Winter Cotton", "4.5 meters", 3100, 5100, None, 16, ["Stone Brown", "Charcoal", "Black"], "/images/categories/khaddar.jpg", False, True, True),
    ("Olive Loom Khaddar", "FA-KHA-303", "khaddar", "khaddar", "Textured Khaddar", "Heritage Grade", "100% Hand-Spun Cotton", "4.5 meters", 2850, 4650, None, 24, ["Olive", "Stone Brown", "Taupe"], "/images/categories/khaddar.jpg", False, False, True),
    ("Espresso Royal Khaddar", "FA-KHA-304", "khaddar", "winter-collection", "Double-Weave Khaddar", "Signature Luxury", "Brushed Winter Khaddar", "4.5 meters", 3300, 5450, 4950, 18, ["Stone Brown", "Black", "Night Bordeaux"], "/images/categories/khaddar.jpg", True, False, False),
    ("Ash Mist Khaddar", "FA-KHA-305", "khaddar", "classic-collection", "Soft-Finish Khaddar", "Winter Heritage", "Combed Cotton Khaddar", "4.5 meters", 2950, 4850, None, 20, ["Dove Grey", "Charcoal", "Off White"], "/images/categories/khaddar.jpg", False, True, False),

    # Wash & Wear (5 suits)
    ("Charcoal Executive Wash & Wear", "FA-WNW-401", "wash-and-wear", "wash-and-wear", "Tropical Suiting", "Executive Grade", "Poly-Viscose Blend", "4.5 meters", 2100, 3550, 3250, 40, ["Charcoal", "Navy", "Black"], "/images/categories/wash-and-wear.jpg", True, True, False),
    ("Navy Royal Wash & Wear", "FA-WNW-402", "wash-and-wear", "executive-collection", "Wrinkle-Free Suiting", "Executive Grade", "Micro-Poly Viscose", "4.5 meters", 2300, 3850, None, 32, ["Navy", "Charcoal", "Dove Grey"], "/images/categories/wash-and-wear.jpg", True, False, True),
    ("Bordeaux Festive Suiting", "FA-WNW-403", "wash-and-wear", "luxury-collection", "Festive Velvet-Finish", "Signature Luxury", "Premium Blended Suiting", "4.5 meters", 3800, 6200, 5700, 12, ["Night Bordeaux", "Black"], "/images/hero/bordeaux-packaging.jpg", True, True, True),
    ("Onyx Classic Wash & Wear", "FA-WNW-404", "wash-and-wear", "wash-and-wear", "All-Season Suiting", "Executive Grade", "Fine Poly-Viscose", "4.5 meters", 2200, 3700, None, 35, ["Black", "Charcoal", "Navy"], "/images/categories/wash-and-wear.jpg", False, True, False),
    ("Taupe Mist Wash & Wear", "FA-WNW-405", "wash-and-wear", "executive-collection", "Soft-Fall Suiting", "Premium Grade", "Breathable Poly-Viscose", "4.5 meters", 2400, 4000, 3750, 28, ["Taupe", "Stone Brown", "Off White"], "/images/categories/wash-and-wear.jpg", False, False, True),

    # Karandi (5 suits)
    ("Textured Sand Karandi", "FA-KAR-501", "karandi", "winter-collection", "Slub Karandi", "Premium Karandi", "Cotton-Blend Karandi", "4.5 meters", 3200, 5400, 4950, 15, ["Taupe", "Olive", "Stone Brown"], "/images/categories/khaddar.jpg", False, False, True),
    ("Camel Heritage Karandi", "FA-KAR-502", "karandi", "winter-collection", "Fine Winter Karandi", "Heritage Grade", "100% Cotton Karandi", "4.5 meters", 3400, 5600, None, 18, ["Stone Brown", "Taupe", "Champagne"], "/images/categories/khaddar.jpg", True, True, False),
    ("Charcoal Slub Karandi", "FA-KAR-503", "karandi", "executive-collection", "Executive Karandi", "Executive Grade", "Cotton-Wool Blend Karandi", "4.5 meters", 3500, 5800, None, 20, ["Charcoal", "Black", "Navy"], "/images/categories/wash-and-wear.jpg", False, True, False),
    ("Bordeaux Noble Karandi", "FA-KAR-504", "karandi", "luxury-collection", "Festive Karandi", "Signature Luxury", "Fine Weave Karandi", "4.5 meters", 3600, 6100, 5650, 14, ["Night Bordeaux", "Black"], "/images/hero/bordeaux-packaging.jpg", True, False, True),
    ("Ivory Dawn Karandi", "FA-KAR-505", "karandi", "classic-collection", "Mid-Season Karandi", "Premium Karandi", "Soft Cotton Karandi", "4.5 meters", 3100, 5200, None, 22, ["Off White", "Champagne", "Dove Grey"], "/images/categories/khaddar.jpg", False, False, False),

    # Latha (5 suits)
    ("Classic Latha White", "FA-LAT-601", "latha", "classic-collection", "Starched Latha", "Heritage Grade", "100% Mercerized Cotton", "4.5 meters", 2700, 4400, None, 20, ["Pure White", "Off White"], "/images/categories/cotton-white.jpg", False, False, False),
    ("Royal Pure White Latha", "FA-LAT-602", "latha", "luxury-collection", "Egyptian Latha", "Signature Luxury", "100% Long-Staple Cotton", "4.5 meters", 3100, 5100, 4750, 25, ["Pure White", "Off White"], "/images/categories/cotton-white.jpg", True, True, True),
    ("Pearl Cream Latha", "FA-LAT-603", "latha", "classic-collection", "Soft-Finish Latha", "Heritage Grade", "100% Combed Cotton", "4.5 meters", 2800, 4600, None, 22, ["Off White", "Champagne"], "/images/categories/cotton-white.jpg", False, True, False),
    ("Summer Crisp Latha", "FA-LAT-604", "latha", "summer-collection", "Lightweight Latha", "Fine Cotton", "100% Breathable Cotton", "4.5 meters", 2600, 4250, None, 30, ["Pure White", "Dove Grey"], "/images/categories/cotton-white.jpg", False, False, True),
    ("Imperial Gold-Edge Latha", "FA-LAT-605", "latha", "executive-collection", "Formal Latha", "Executive Grade", "Double-Mercerized Cotton", "4.5 meters", 3250, 5350, 4950, 16, ["Pure White", "Off White", "Champagne"], "/images/hero/signature-packaging.jpg", True, False, True),
]


class Command(BaseCommand):
    help = "Seeds initial RBAC roles, Super Admin, 10 collections, fabric categories, colors, products, and suppliers."

    def handle(self, *args, **options):
        for name, slug, desc, perms in ROLES:
            Role.objects.update_or_create(slug=slug, defaults={"name": name, "description": desc, "permissions": perms, "is_system": True})

        sa_role = Role.objects.get(slug="super-admin")
        email = os.getenv("SUPERADMIN_EMAIL", "admin@fafabrics.pk").lower()
        pw = os.getenv("SUPERADMIN_PASSWORD", "FAFabrics@2026")
        if not User.objects.filter(email=email).exists():
            User.objects.create_superuser(email=email, password=pw, full_name="Fahad Afzal", role=sa_role, phone="03431790676", whatsapp="03431790676")

        col_map = {}
        for idx, (name, slug, img, desc) in enumerate(COLLECTIONS):
            obj, _ = Collection.objects.get_or_create(slug=slug, defaults={"name": name, "image_url": img, "description": desc, "sort_order": idx})
            col_map[slug] = obj

        cat_map = {}
        for idx, (name, slug, img) in enumerate(CATEGORIES):
            obj, _ = Category.objects.get_or_create(slug=slug, defaults={"name": name, "image_url": img, "sort_order": idx})
            cat_map[slug] = obj

        clr_map = {}
        for name, hex_code in COLORS:
            obj, _ = Color.objects.get_or_create(name=name, defaults={"hex_code": hex_code})
            clr_map[name] = obj

        for (name, sku, cat_s, col_s, variety, quality, comp, length, p_price, s_price, d_price, stock, clrs, img, feat, best, new_a) in PRODUCTS:
            prod, created = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name, "category": cat_map.get(cat_s), "collection": col_map.get(col_s),
                    "variety": variety, "quality": quality, "composition": comp, "length": length,
                    "description": f"Premium unstitched {variety} from BinFahad Fabric's {col_map[col_s].name}. Refined drape and enduring comfort tailored for the modern gentleman.",
                    "purchase_price": Decimal(str(p_price)), "avg_cost": Decimal(str(p_price)),
                    "sale_price": Decimal(str(s_price)),
                    "discount_price": Decimal(str(d_price)) if d_price else None,
                    "wholesale_price": Decimal(str(int(s_price * 0.82))),
                    "stock_qty": 0, "min_stock_alert": 5,
                    "is_featured": feat, "is_bestseller": best, "is_new_arrival": new_a,
                },
            )
            if created:
                prod.colors.set([clr_map[c] for c in clrs if c in clr_map])
                ProductImage.objects.create(product=prod, image_url=img, is_primary=True, sort_order=0)
                ProductImage.objects.create(product=prod, image_url="/images/hero/signature-packaging.jpg", is_primary=False, sort_order=1)
                record_stock_movement(product=prod, tx_type="opening", reference_no=f"OPEN-{sku}", stock_in=stock, unit_cost=Decimal(str(p_price)), notes="Initial opening stock")

        Supplier.objects.get_or_create(phone="03001112233", defaults={"name": "Faisalabad Heritage Mills", "business_name": "Faisalabad Heritage Textile Mills", "contact_person": "Tariq Mahmood", "city": "Faisalabad", "whatsapp": "03001112233"})
        Supplier.objects.get_or_create(phone="03214445566", defaults={"name": "Lahore Fine Weaves", "business_name": "Lahore Fine Weaves Pvt Ltd", "contact_person": "Kamran Siddiqui", "city": "Lahore", "whatsapp": "03214445566"})

        # Seed Chart of Accounts, default Financial Accounts, and 11 Expense Categories
        for code, name, cat in DEFAULT_COA:
            ChartOfAccount.objects.get_or_create(code=code, defaults={"name": name, "category": cat, "is_system": True})
        coa_cash = ChartOfAccount.objects.get(code="1000")
        FinancialAccount.objects.get_or_create(name="Cash in Hand", defaults={"account_type": "cash", "coa": coa_cash, "description": "Main shop cash drawer"})
        FinancialAccount.objects.get_or_create(name="Main Bank Account", defaults={"account_type": "bank", "bank_name": "Meezan Bank", "coa": coa_cash, "description": "Primary business bank account"})

        for cname in [
            "Electricity", "Shop Rent", "Employee Salary", "Transportation", "Packaging",
            "Internet", "Marketing", "Maintenance", "Office Supplies", "Delivery Charges", "Other Expenses",
        ]:
            ExpenseCategory.objects.get_or_create(name=cname)

        self.stdout.write(self.style.SUCCESS(f"Seeded {Role.objects.count()} roles, {Collection.objects.count()} collections, {Category.objects.count()} categories, {Product.objects.count()} products, {FinancialAccount.objects.count()} accounts, {ExpenseCategory.objects.count()} expense categories."))
