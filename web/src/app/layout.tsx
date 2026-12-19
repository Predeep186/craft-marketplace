import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { RoleProvider } from "@/context/RoleContext";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Craftfully Yours — Handcrafted by Verified Indian Artisans",
  description:
    "Discover one-of-a-kind Indian crafts, commission bespoke studio pieces, or book 24-hour local artisan pickup — all protected by escrow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#FAF6F0] text-[#1F1915] font-sans selection:bg-[#B5492B]/15 selection:text-[#93381F]">
        <RoleProvider>
          <AuthProvider>{children}</AuthProvider>
        </RoleProvider>
      </body>
    </html>
  );
}
