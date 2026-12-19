"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { UserRole, useRole } from "@/context/RoleContext";
import { Navbar } from "./Navbar";

export function WorkspaceShell({
  expectedRole,
  eyebrow,
  title,
  description,
  features,
}: {
  expectedRole: UserRole;
  eyebrow: string;
  title: string;
  description: string;
  features: string[];
}) {
  const { setRole } = useRole();

  useEffect(() => {
    setRole(expectedRole);
  }, [expectedRole, setRole]);

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C6157] hover:text-[#1F1915]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Buyer Storefront
        </Link>

        <div className="mt-6 rounded-3xl border border-[#E6DDD0] bg-white p-8 shadow-sm sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B5492B]">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1915]">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5A4F45]">
            {description}
          </p>

          <div className="mt-6 space-y-2.5 border-t border-[#F0E7DC] pt-6">
            {features.map((f) => (
              <div key={f} className="flex items-start gap-2.5 text-sm text-[#3E352E]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E4D3B]" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
