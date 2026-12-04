import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { getCategories, getProductById } from "@/lib/repo";

export default async function EditProductPage({ params }) {
  const { id } = await params;
  const product = getProductById(Number(id));
  if (!product) notFound();
  const categories = getCategories();
  return <ProductForm product={product} categories={categories} />;
}
