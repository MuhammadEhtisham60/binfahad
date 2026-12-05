"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowRightLeft, BarChart3, Bell, Boxes, ChevronDown, ClipboardList, CreditCard, ExternalLink,
  FolderKanban, Landmark, LayoutDashboard, LogOut, Menu, MessageCircle,
  Package, Receipt, RotateCcw, Settings, Shield, ShoppingBag, ShoppingCart,
  Store, Tags, TrendingUp, Truck, Users, Wallet, X,
} from "lucide-react";
import { logoutAuth } from "@/store/authSlice";
import { useGetNotificationsQuery } from "@/store/api";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [
      { key: "dashboard", href: "/erp", label: "Dashboard", icon: LayoutDashboard },
      { key: "notifications", href: "/erp/notifications", label: "Notifications", icon: Bell },
      { key: "reports", href: "/erp/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    title: "Catalog & Inventory",
    items: [
      { key: "collections", href: "/erp/collections", label: "Collections", icon: FolderKanban },
      { key: "categories", href: "/erp/categories", label: "Categories", icon: Tags },
      { key: "products", href: "/erp/products", label: "Products", icon: Package },
      { key: "inventory", href: "/erp/inventory", label: "Inventory", icon: Boxes },
      { key: "stock_ledger", href: "/erp/stock-ledger", label: "Stock Ledger", icon: ClipboardList },
    ],
  },
  {
    title: "Purchasing",
    items: [
      { key: "suppliers", href: "/erp/suppliers", label: "Suppliers", icon: Truck },
      { key: "purchases", href: "/erp/purchases", label: "Purchases", icon: ShoppingBag },
      { key: "purchase_payments", href: "/erp/purchase-payments", label: "Purchase Payments", icon: Wallet },
    ],
  },
  {
    title: "Sales & Orders",
    items: [
      { key: "sales", href: "/erp/sales", label: "Sales (POS)", icon: Store },
      { key: "orders", href: "/erp/orders", label: "Website Orders", icon: ShoppingCart },
      { key: "whatsapp_orders", href: "/erp/whatsapp-orders", label: "WhatsApp Orders", icon: MessageCircle },
      { key: "returns", href: "/erp/returns", label: "Returns & Exchanges", icon: RotateCcw },
    ],
  },
  {
    title: "Accounts & Finance",
    items: [
      { key: "accounts", href: "/erp/accounts", label: "Accounts & Ledgers", icon: Landmark },
      { key: "accounts", href: "/erp/account-transfers", label: "Account Transfers", icon: ArrowRightLeft },
      { key: "expenses", href: "/erp/expenses", label: "Expenses", icon: Receipt },
      { key: "profit_loss", href: "/erp/profit-loss", label: "Profit & Loss", icon: TrendingUp },
      { key: "payments", href: "/erp/payments", label: "Sales Payments", icon: CreditCard },
      { key: "reports", href: "/erp/reports", label: "Financial Reports", icon: BarChart3 },
    ],
  },
  {
    title: "Administration",
    items: [
      { key: "customers", href: "/erp/customers", label: "Customers", icon: Users },
      { key: "users", href: "/erp/users", label: "User Management", icon: Shield },
      { key: "notifications", href: "/erp/notifications", label: "Notifications", icon: Bell },
      { key: "settings", href: "/erp/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function ErpShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const { access, user, hydrated } = useSelector((s) => s.auth);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState({});

  const { data: notifications = [] } = useGetNotificationsQuery(undefined, { skip: !access });
  const unread = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (hydrated && (!access || (!user?.is_staff_member && !user?.is_superuser))) {
      router.replace("/erp/login");
    }
  }, [hydrated, access, user, router]);

  if (!hydrated || !access) {
    return <div className="min-h-screen bg-smoke grid place-items-center text-stone text-sm">Loading ERP Backoffice…</div>;
  }

  const allowed = new Set(user?.allowed_modules || []);
  const isSuper = !!user?.is_superuser;

  const sidebar = (
    <div className="flex flex-col h-full bg-[#111010] text-smoke">
      <div className="p-5 border-b border-taupe/20 flex items-center justify-between">
        <div>
          <p className="font-logo font-bold text-3xl leading-none tracking-[0.04em]">FA Fabric&apos;s</p>
          <p className="text-[0.6rem] tracking-[0.35em] text-taupe uppercase">ERP &amp; Inventory Suite</p>
        </div>
        <button type="button" onClick={() => setMobileOpen(false)} className="lg:hidden p-1 text-taupe"><X size={20} /></button>
      </div>

      <nav className="flex-1 overflow-y-auto sidebar-scroll p-3 space-y-4">
        {NAV_GROUPS.map((g) => {
          const visibleItems = g.items.filter((it) => isSuper || allowed.has(it.key));
          if (!visibleItems.length) return null;
          const isClosed = !!collapsed[g.title];
          return (
            <div key={g.title}>
              <button type="button" onClick={() => setCollapsed((c) => ({ ...c, [g.title]: !c[g.title] }))}
                className="w-full flex items-center justify-between px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.25em] text-taupe/80 hover:text-taupe">
                <span>{g.title}</span>
                <ChevronDown size={13} className={`transition-transform ${isClosed ? "-rotate-90" : ""}`} />
              </button>
              {!isClosed && (
                <div className="mt-1 space-y-0.5">
                  {visibleItems.map((it) => {
                    const Icon = it.icon;
                    const active = pathname === it.href;
                    return (
                      <Link key={it.href} href={it.href} onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between px-3 py-2 text-xs rounded-sm transition ${active ? "bg-bordeaux text-smoke font-medium" : "text-smoke/75 hover:bg-white/5 hover:text-smoke"}`}>
                        <span className="flex items-center gap-2.5"><Icon size={15} strokeWidth={1.6} />{it.label}</span>
                        {it.key === "notifications" && unread > 0 && (
                          <span className="bg-taupe text-ink text-[0.6rem] font-semibold px-1.5 py-0.5 rounded-full">{unread}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-taupe/20 space-y-2 text-xs">
        <Link href="/" target="_blank" className="flex items-center gap-2 text-taupe hover:text-smoke"><ExternalLink size={14} /> View Storefront</Link>
        <button type="button" onClick={() => { dispatch(logoutAuth()); router.replace("/erp/login"); }}
          className="flex items-center gap-2 text-smoke/70 hover:text-red-300"><LogOut size={14} /> Sign Out</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f6f5] text-ink flex">
      <aside className="hidden lg:block w-64 fixed inset-y-0 left-0 z-30">{sidebar}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)}>
          <aside className="w-64 h-full" onClick={(e) => e.stopPropagation()}>{sidebar}</aside>
        </div>
      )}

      <div className="flex-1 lg:ml-64 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-stone/20 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="lg:hidden p-1.5"><Menu size={20} /></button>
            <span className="text-xs uppercase tracking-widest text-stone hidden sm:inline">Business Management Backoffice</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/erp/notifications" className="relative p-1.5 text-stone hover:text-bordeaux">
              <Bell size={18} />
              {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-bordeaux text-smoke text-[0.6rem] grid place-items-center">{unread}</span>}
            </Link>
            <div className="text-right leading-tight">
              <p className="text-xs font-medium">{user?.full_name}</p>
              <p className="text-[0.65rem] text-stone uppercase tracking-wider">{user?.role_name || (isSuper ? "Super Admin" : "Staff")}</p>
            </div>
          </div>
        </header>
        <main className="p-4 lg:p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
