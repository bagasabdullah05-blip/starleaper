"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/id", label: "ID Pemain" },
  { href: "/build", label: "Build" },
  { href: "/damage", label: "Damage" },
  { href: "/buffer", label: "Buffer" },
  { href: "/banding", label: "Banding" },
  { href: "/koleksi", label: "Koleksi" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex min-w-0 max-w-[54vw] items-center gap-0.5 overflow-x-auto text-sm sm:max-w-none">
      {LINKS.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition sm:px-2.5 sm:text-xs ${
              active
                ? "bg-accent/15 text-accent"
                : "text-zinc-400 hover:bg-white/5 hover:text-foreground"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
