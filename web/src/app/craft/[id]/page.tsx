import { notFound } from "next/navigation";
import { CraftDetailClient } from "@/components/CraftDetailClient";
import { CraftProduct, extractProductsList } from "@/lib/craft";

export const dynamic = "force-dynamic";

async function getCraftById(id: string): Promise<CraftProduct | null> {
  const base = process.env.API_BACKEND_URL || "http://127.0.0.1:5000";
  try {
    const res = await fetch(`${base}/api/products`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    const list = extractProductsList(data);
    return list.find((p) => String(p.id) === String(id)) || null;
  } catch {
    return null;
  }
}

export default async function CraftDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getCraftById(id);
  if (!product) notFound();
  return <CraftDetailClient product={product} />;
}
