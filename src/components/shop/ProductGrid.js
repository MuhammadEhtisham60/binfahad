import ProductCard from "./ProductCard";
import { Reveal } from "@/components/animation/Motion";

export default function ProductGrid({ products }) {
  if (!products.length)
    return (
      <div className="text-center py-20 border border-dashed border-taupe/50">
        <p className="font-serif text-3xl">No products found</p>
        <p className="text-stone mt-2">Try adjusting your filters or browse another collection.</p>
      </div>
    );
  return (
    <Reveal stagger={0.07} y={30} className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10 lg:gap-y-14">
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </Reveal>
  );
}
