"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { characters, characterImage, type GameCharacter } from "@/lib/characters";
import { MAX_LEVEL } from "@/lib/level";

type UnitEntry = { stars: number; level: number };
type Collection = Record<string, UnitEntry>;

const LS_KEY = "slh_collection";

export default function KoleksiPage() {
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [collection, setCollection] = useState<Collection>({});
  const [query, setQuery] = useState("");
  const [rarity, setRarity] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then(async (u) => {
        if (u && u.id) {
          setUser(u);
          const res = await fetch("/api/collection");
          if (res.ok) setCollection(await res.json());
        } else {
          try {
            const local = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}");
            setCollection(local);
          } catch {}
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const update = (id: string, patch: Partial<UnitEntry>) => {
    setCollection((prev) => {
      const cur = prev[id] ?? { stars: 0, level: 1 };
      const next = { ...cur, ...patch };
      if (next.stars <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const save = async () => {
    if (user) {
      const res = await fetch("/api/collection", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(collection),
      });
      if (!res.ok) return;
    } else {
      localStorage.setItem(LS_KEY, JSON.stringify(collection));
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return characters.filter((c) => {
      if (rarity && c.rarity !== rarity) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
    });
  }, [query, rarity]);

  const total = Object.keys(collection).length;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Koleksi Unit</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Tandai unit yang kamu punya, atur bintang ★ dan levelnya.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={!loaded}
          className={saved ? "btn-ghost" : "btn-primary"}
        >
          {saved ? "Tersimpan ✓" : "Simpan"}
        </button>
      </header>

      {!loaded ? (
        <p className="text-sm text-zinc-500">Memuat...</p>
      ) : user ? (
        <div className="card flex items-center gap-2 border-emerald-500/25 p-3 text-sm text-emerald-300">
          <span className="badge border-emerald-500/40 bg-emerald-500/10 text-emerald-300">
            Akun
          </span>
          <span>
            Masuk sebagai <span className="font-semibold">{user.name}</span> — koleksi
            tersimpan di server.
          </span>
        </div>
      ) : (
        <div className="card border-amber-500/30 p-3 text-sm text-amber-200">
          <span className="badge mr-2 border-amber-500/40 bg-amber-500/10 text-amber-200">
            Tamu
          </span>
          Koleksi hanya tersimpan di browser ini.{" "}
          <a href="/akun" className="underline decoration-amber-300/60 hover:text-white">
            Masuk / daftar
          </a>{" "}
          agar tersimpan di server.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari karakter..."
          className="field min-w-44 flex-1"
        />
        {["SSR", "SR", "108 Stars", "R"].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRarity(rarity === r ? null : r)}
            className={`chip ${rarity === r ? "chip-on" : "chip-off"}`}
          >
            {r}
          </button>
        ))}
        <span className="badge border-border text-zinc-400">{total} ditandai</span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {filtered.map((c) => (
          <UnitCard
            key={c.id}
            c={c}
            entry={collection[c.id]}
            onChange={(patch) => update(c.id, patch)}
          />
        ))}
      </div>
    </div>
  );
}

function UnitCard({
  c,
  entry,
  onChange,
}: {
  c: GameCharacter;
  entry?: UnitEntry;
  onChange: (patch: Partial<UnitEntry>) => void;
}) {
  const stars = entry?.stars ?? 0;
  const level = entry?.level ?? 1;
  const fill = ((level - 1) / (MAX_LEVEL - 1)) * 100;
  return (
    <div
      className={`card flex items-center gap-3 p-3 ${
        stars > 0 ? "border-accent/40" : ""
      }`}
    >
      <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-[#0c1018]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={characterImage(c)}
          alt={c.name}
          loading="lazy"
          className="size-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold">{c.name}</span>
          <span className="badge shrink-0 border-border text-zinc-500">{c.rarity}</span>
        </div>
        <div className="truncate text-[10px] text-zinc-500">{c.title}</div>
        <div className="mt-1 flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Bintang ${n}`}
              onClick={() => onChange({ stars: stars === n ? 0 : n })}
              className={`text-base leading-none transition ${
                n <= stars
                  ? "text-accent drop-shadow-[0_0_5px_rgba(224,177,92,0.4)]"
                  : "text-zinc-700 hover:text-zinc-500"
              }`}
            >
              ★
            </button>
          ))}
          {stars > 0 && (
            <span className="ml-1 text-[10px] text-zinc-500">{stars}★</span>
          )}
        </div>
        {stars > 0 && (
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="range"
              min={1}
              max={MAX_LEVEL}
              value={level}
              onChange={(e) => onChange({ level: Number(e.target.value) })}
              className="w-full"
              style={{ "--fill": `${fill}%` } as CSSProperties}
            />
            <span className="w-7 text-right text-xs font-bold tabular-nums text-accent">
              {level}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
