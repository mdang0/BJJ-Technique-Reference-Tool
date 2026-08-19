import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "Jiu-Jitsu Technique Reference",
  description:
    "Browse Jiu-Jitsu techniques by category, see which high-level competitors use them, and follow combo chains.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 font-sans text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6">
            <Link href="/" className="font-semibold tracking-tight">
              Brazilian Jiu-Jitsu Technique Reference Tool
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
      </body>
    </html>
  );
}
