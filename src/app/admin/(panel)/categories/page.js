import CategoryManager from "@/components/admin/CategoryManager";
import { getCategories } from "@/lib/repo";

export default function AdminCategoriesPage() {
  const categories = getCategories();
  return <CategoryManager categories={categories} />;
}
