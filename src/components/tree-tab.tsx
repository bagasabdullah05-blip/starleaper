"use client";

import { useMemo } from "react";
import type { TreeData, TreePanel } from "@/lib/game";
import { MAX_LEVEL } from "@/lib/level";

const STAT_TOKEN: Record<string, string> = {
  ATK: "PATK",
  MATK: "MATK",
  DEF: "PDEF",
  MDEF: "MDEF",
  HP: "HP",
};

const STAT_LABEL: Record<string, string> = {
  HP: "HP",
  PATK: "ATK Fisik",
  MATK: "ATK Sihir",
  PDEF: "DEF Fisik",
  MDEF: "DEF Sihir",
};

export function TreeTab({
  tree,
  owned,
  toggle,
  level,
  stars,
}: {
  tree: TreeData | null;
  owned: Set<number>;
  toggle: (i: number) => void;
  level: number;
  stars: number;
}) {
  const grid = useMemo(() => {
    if (!tree) return null;
    const g: Record<string, TreePanel> = {};
    for (const p of tree.panels) g[`${p.x},${p.y}`] = p;
    return g;
  }, [tree]);

  const bonuses = useMemo(() => {
    if (!tree) return null;
    const total: Record<string, number> = { HP: 0, PATK: 0, MATK: 0, PDEF: 0, MDEF: 0 };
    let count = 0;
    for (const p of tree.panels) {
      if (!owned.has(p.i) || !p.effect) continue;
      count++;
      for (const part of p.effect.split(",")) {
        const m = part.trim().match(/^([A-Za-z]+)\s*\+\s*(\d+)$/);
        if (!m) continue;
        const key = STAT_TOKEN[m[1]];
        if (key) total[key] += Number(m[2]);
      }
    }
    return { count, total };
  }, [tree, owned]);

  if (!tree || !grid) {
    return (
      <p className="text-sm text-zinc-500">
        Pohon talenta untuk karakter ini belum tersedia di data datamine.
      </p>
    );
  }

  const isLocked = (p: TreePanel) =>
    (p.unlock?.includes("Level ") &&
      level < Number(p.unlock.match(/Level (\d+)/)?.[1] ?? 0)) ||
    (p.unlock?.includes("Limit Break ") &&
      stars < Number(p.unlock.match(/Limit Break (\d+)/)?.[1] ?? 0));

  const count = bonuses?.count ?? 0;

  return (
    <div className="space-y-3">
      <div className="card p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-400">
            Ketuk panel untuk menandai yang sudah dibuka. Panel terkunci mengikuti Lv &
            bintang.
          </span>
          <span className="font-bold text-accent">{count}/25</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1b2130]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#c9963f] to-[#f5cb7a] transition-all"
            style={{ width: `${(count / 25) * 100}%` }}
          />
        </div>

        <div className="mt-4 flex justify-center">
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 7 * 3 }, (_, k) => {
              const y = Math.floor(k / 3);
              const x = (k % 3) - 1;
              const p = grid[`${x},${y}`];
              if (!p) return <div key={k} className="size-16" />;
              const isOwned = owned.has(p.i);
              const isStat = p.name.startsWith("Panel ");
              const locked = isLocked(p);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggle(p.i)}
                  disabled={locked}
                  title={`${p.name}${p.effect ? ` — ${p.effect}` : ""}${locked ? " (terkunci)" : ""}`}
                  className={`grid size-16 place-items-center rounded-xl border p-1.5 text-center text-[9px] font-medium leading-tight transition ${
                    isOwned
                      ? "border-accent/70 bg-accent/15 text-accent shadow-[0_0_18px_-8px_rgba(224,177,92,0.6)]"
                      : locked
                        ? "cursor-not-allowed border-border/60 bg-[#0e121a] text-zinc-600"
                        : "border-border bg-card-2 text-zinc-400 hover:border-zinc-500 hover:text-foreground"
                  }`}
                >
                  <span className="line-clamp-3">
                    {locked ? "🔒 " : ""}
                    {isStat ? p.name.replace("Panel ", "") : p.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-border/70 bg-white/[0.02] p-2.5 text-center text-[11px] sm:grid-cols-5">
          {Object.entries(bonuses?.total ?? {}).map(([k, v]) => (
            <div key={k}>
              <div className="text-zinc-500">{STAT_LABEL[k]}</div>
              <div className="font-bold text-zinc-200">+{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {tree.panels.map((p) => {
          const locked = isLocked(p);
          return (
            <div
              key={p.i}
              className={`card p-3 text-sm transition ${
                owned.has(p.i) ? "border-accent/40" : ""
              } ${locked ? "opacity-60" : ""}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggle(p.i)}
                  disabled={locked}
                  aria-label={`Tandai ${p.name}`}
                  className={`grid size-5 shrink-0 place-items-center rounded-md border text-[10px] transition ${
                    owned.has(p.i)
                      ? "border-accent bg-accent text-black"
                      : locked
                        ? "cursor-not-allowed border-border text-zinc-700"
                        : "border-border text-transparent hover:border-zinc-500"
                  }`}
                >
                  {locked && !owned.has(p.i) ? "🔒" : "✓"}
                </button>
                <span className="font-semibold">{p.name}</span>
                {p.unlock && (
                  <span className="badge border-border text-zinc-400">{p.unlock}</span>
                )}
                {p.uses && <span className="badge border-border text-zinc-500">{p.uses}</span>}
                {p.par && <span className="text-[10px] text-zinc-600">prasyarat #{p.par}</span>}
              </div>
              {p.effect && (
                <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-zinc-400">
                  {p.effect}
                </p>
              )}
              {p.mats.length > 0 && (
                <p className="mt-1.5 text-[10px] text-zinc-500">
                  Material: {p.mats.join(", ")}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
