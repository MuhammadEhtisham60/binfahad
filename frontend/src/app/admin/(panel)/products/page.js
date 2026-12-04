import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { getProducts } from "@/lib/repo";
import { formatPKR } from "@/lib/format";
import Img from "@/components/ui/Img";
import DeleteButton from "@/components/admin/DeleteButton";

export default function AdminProductsPage() {
  const products = getProducts();
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-4xl">Products</h1>
          <p className="text-sm text-stone mt-1">{products.length} total products</p>
        </div>
        <Link href="/admin/products/new" className="btn btn-primary"><Plus size={16} /> Add Product</Link>
      </div>

      <div className="bg-white border border-taupe/40 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-widest text-stone bg-stone/5">
            <tr>
              <th className="p-4">Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Flags</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-stone">No products yet. Add your first product.</td></tr>
            )}
            {products.map((p) => (
              <tr key={p.id} className="border-t border-taupe/30 hover:bg-stone/5">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative w-11 aspect-[4/5] bg-stone/10 shrink-0"><Img src={p.images[0]} alt="" sizes="44px" /></div>
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-stone">{p.quality}</p>
                    </div>
                  </div>
                </td>
                <td className="text-stone">{p.sku}</td>
                <td>{p.category_name || "—"}</td>
                <td>{formatPKR(p.price)}</td>
                <td>
                  <span className={p.stock < 1 ? "text-red-700 font-medium" : p.stock <= 5 ? "text-amber-700 font-medium" : ""}>
                    {p.stock}
                  </span>
                </td>
                <td>
                  <div className="flex gap-1.5 flex-wrap">
                    {p.featured && <span className="px-2 py-0.5 text-[0.65rem] uppercase tracking-wider bg-ink text-smoke">Featured</span>}
                    {p.bestseller && <span className="px-2 py-0.5 text-[0.65rem] uppercase tracking-wider bg-bordeaux text-smoke">Bestseller</span>}
                  </div>
                </td>
                <td className="p-4 text-right whitespace-nowrap">
                  <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} className="inline-block p-2 text-stone hover:text-bordeaux"><Pencil size={16} /></Link>
                  <DeleteButton url={`/api/admin/products/${p.id}`} label={p.name} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
