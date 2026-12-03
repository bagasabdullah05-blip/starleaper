import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { AuthBar } from "@/components/auth-bar";
import { NavLinks } from "@/components/nav-links";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Star Leap Hub — Share ID Pemain & Build Karakter",
  description:
    "Direktori ID pemain dan build karakter Suikoden STAR LEAP untuk komunitas Indonesia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-dvh`}>
        <header className="sticky top-0 z-50 border-b border-border/80 bg-background/75 backdrop-blur-xl">
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2.5">
            <Link href="/" className="group flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-b from-[#f5cb7a] to-[#c9963f] text-sm font-black text-black shadow-[0_6px_18px_-8px_rgba(224,177,92,0.8)]">
                ★
              </span>
              <span className="text-sm font-bold tracking-tight sm:text-base">
                Star Leap <span className="text-accent">Hub</span>
              </span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <NavLinks />
              <span className="hidden h-5 w-px bg-border sm:block" />
              <AuthBar />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-4xl px-4 pb-12 pt-6">
          <div className="border-t border-border/60 pt-4 text-xs text-zinc-500">
            Data karakter & datamine bersumber dari{" "}
            <span className="text-zinc-400">Gensopedia STAR LEAP</span> (CC BY-NC-SA 4.0).
            Situs komunitas tidak resmi, tidak berafiliasi dengan Konami.
          </div>
        </footer>
      </body>
    </html>
  );
}
