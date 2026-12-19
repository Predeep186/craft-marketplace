import { Suspense } from "react";
import { CustomClient } from "@/components/CustomClient";

export const dynamic = "force-dynamic";

export default function CustomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF6F0] p-10 text-center text-sm text-[#6C6157]">
          Loading Bespoke Commissions...
        </div>
      }
    >
      <CustomClient />
    </Suspense>
  );
}
