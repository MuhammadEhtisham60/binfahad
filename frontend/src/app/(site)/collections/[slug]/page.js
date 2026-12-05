import { notFound } from "next/navigation";
import Catalog from "@/components/shop/Catalog";
import { fetchCategoryOrCollection } from "@/lib/backend-api";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = await fetchCategoryOrCollection(slug);
  if (!c) return {};
  return {
    title: `${c.name} Collection – Men's Unstitched Fabric`,
    description: c.description,
    alternates: { canonical: `/collections/${c.slug}` },
    openGraph: { title: `${c.name} Collection | BinFahad Fabric's`, description: c.description, images: c.image ? [c.image] : undefined },
  };
}

export default async function CollectionPage({ params, searchParams }) {
  const { slug } = await params;
  const c = await fetchCategoryOrCollection(slug);
  if (!c) notFound();
  return (
    <Catalog category={c} count={c.product_count} searchParams={await searchParams} eyebrow="Collection"
      title={`${c.name} Collection`} subtitle={c.description} image={c.image} />
  );
}
