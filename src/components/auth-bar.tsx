"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type User = { id: string; name: string } | null;

export function AuthBar() {
  const [user, setUser] = useState<User>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((u) => setUser(u && u.id ? u : null))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const logout = async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    window.location.reload();
  };

  if (!loaded) return <span className="h-8 w-16" />;

  if (!user) {
    return (
      <Link href="/akun" className="btn-primary !px-3 !py-1.5 text-xs">
        Masuk
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2 text-xs">
      <Link
        href="/koleksi"
        className="flex items-center gap-1.5 rounded-lg border border-border px-2 py-1 text-zinc-300 transition hover:border-accent/50 hover:text-accent"
      >
        <span className="grid size-4 place-items-center rounded-full bg-accent/20 text-[9px] font-bold text-accent">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        {user.name}
      </Link>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg px-1.5 py-1 text-zinc-500 transition hover:text-red-300"
      >
        Keluar
      </button>
    </div>
  );
}
