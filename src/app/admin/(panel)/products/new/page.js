import ProductForm from "@/components/admin/ProductForm";
import { getCategories } from "@/lib/repo";

export default function NewProductPage() {
  const categories = getCategories();
  return <ProductForm categories={categories} />;
}
