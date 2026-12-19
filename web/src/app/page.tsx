import { StorefrontClient } from "@/components/StorefrontClient";
import { CraftProduct, extractProductsList } from "@/lib/craft";

export const dynamic = "force-dynamic";

async function getProducts(): Promise<CraftProduct[]> {
  const base = process.env.API_BACKEND_URL || "http://127.0.0.1:5000";
  try {
    const res = await fetch(`${base}/api/products`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return extractProductsList(data);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const products = await getProducts();
  return <StorefrontClient initialProducts={products} />;
}
