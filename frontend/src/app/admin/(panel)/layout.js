import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutDashboard, Package, ShoppingCart, Tags, Users, ExternalLink } from "lucide-react";
import { getSession } from "@/lib/auth";
import LogoutButton from "@/components/admin/LogoutButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

const NAV = [
  ["/admin", "Dashboard", LayoutDashboard], ["/admin/products", "Products", Package], ["/admin/orders", "Orders", ShoppingCart],
  ["/admin/categories", "Categories", Tags], ["/admin/customers", "Customers", Users],
];

export default async function AdminLayout({ children }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return (
    <div className="min-h-screen bg-smoke lg:flex">
      <aside className="bg-ink text-smoke lg:w-64 lg:min-h-screen lg:fixed lg:inset-y-0 p-5 flex lg:flex-col gap-4 lg:gap-8 items-center lg:items-stretch overflow-x-auto">
        <div className="hidden lg:block"><p className="font-logo font-bold text-3xl leading-none tracking-[0.04em]">FA Fabric&apos;s</p><p className="text-[0.6rem] tracking-[0.4em] text-taupe uppercase mt-1">Admin</p></div>
        <nav className="flex lg:flex-col gap-1 flex-1" aria-label="Admin">
          {NAV.map(([h, l, Icon]) => (
            <Link key={h} href={h} className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-bordeaux transition-colors whitespace-nowrap"><Icon size={17} strokeWidth={1.5} />{l}</Link>
          ))}
        </nav>
        <div className="flex lg:flex-col gap-1 text-sm">
          <Link href="/erp" className="flex items-center gap-3 px-3 py-2.5 bg-bordeaux/80 hover:bg-bordeaux whitespace-nowrap"><ExternalLink size={16} />Full ERP Suite</Link>
          <Link href="/" target="_blank" className="flex items-center gap-3 px-3 py-2.5 hover:bg-bordeaux whitespace-nowrap"><ExternalLink size={16} />View Site</Link>
          <p className="hidden lg:block px-3 text-xs text-taupe truncate">{session.email}</p>
          <LogoutButton />
        </div>
      </aside>
      <div className="lg:ml-64 flex-1 p-5 lg:p-10 min-w-0">{children}</div>
    </div>
  );
}
