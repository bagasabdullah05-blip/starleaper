"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { characterImage, ELEMENT_LABEL, ROLE_LABEL, type GameCharacter } from "@/lib/characters";
import type { DamageRow } from "@/lib/damage";

type Mode = "both" | "physical" | "magic";

const MODE_LABEL: Record<Mode, string> = {
  both: "Terbaik",
  physical: "Fisik",
  magic: "Sihir",
};

export function DamageRanking({ rows }: { rows: DamageRow[] }) {
  const [mode, setMode] = useState<Mode>("both");
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(30);

  const scored = useMemo(() => {
    const score = (r: DamageRow) =>
      mode === "physical" ? r.physScore : mode === "magic" ? r.magScore : r.bestScore;
    return rows
      .filter((r) => {
        if (mode === "physical" && r.physPower === 0) return false;
        if (mode === "magic" && r.magPower === 0) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          r.character.name.toLowerCase().includes(q) ||
          r.character.title.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => score(b) - score(a));
  }, [rows, mode, query]);

  const max = scored[0]
    ? mode === "physical"
      ? scored[0].physScore
      : mode === "magic"
        ? scored[0].magScore
        : scored[0].bestScore
    : 1;

  const valueOf = (r: DamageRow) =>
    mode === "physical" ? r.physScore : mode === "magic" ? r.magScore : r.bestScore;
  const rangeOf = (r: DamageRow): [number, number] =>
    mode === "physical"
      ? [r.physMin, r.physMax]
      : mode === "magic"
        ? [r.magMin, r.magMax]
        : [r.bestMin, r.bestMax];
  const exactOf = (r: DamageRow) =>
    mode === "physical" ? r.physExact : mode === "magic" ? r.magExact : r.physScore >= r.magScore ? r.physExact : r.magExact;
  const skillOf = (r: DamageRow) =>
    mode === "magic"
      ? { name: r.magSkill, power: r.magPower, atk: r.matk, kind: "Sihir" }
      : mode === "physical"
        ? { name: r.physSkill, power: r.physPower, atk: r.atk, kind: "Fisik" }
        : r.physScore >= r.magScore
          ? { name: r.physSkill, power: r.physPower, atk: r.atk, kind: "Fisik" }
          : { name: r.magSkill, power: r.magPower, atk: r.matk, kind: "Sihir" };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl border border-border bg-card/70 p-1">
          {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === m ? "bg-accent text-black" : "text-zinc-400 hover:text-foreground"
              }`}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari karakter..."
          className="field min-w-44 flex-1"
        />
      </div>

      <ul className="space-y-2">
        {scored.slice(0, show).map((r, i) => {
          const score = valueOf(r);
          const [rangeMin, rangeMax] = rangeOf(r);
          const sk = skillOf(r);
          const isTop3 = i < 3 && !query;
          const medal = ["🥇", "🥈", "🥉"][i];
          return (
            <li
              key={r.heroId}
              className={`card flex items-center gap-3 p-3 ${
                isTop3 ? "border-accent/40" : ""
              }`}
            >
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold tabular-nums ${
                  isTop3 ? "bg-accent/15 text-accent" : "bg-white/[0.03] text-zinc-500"
                }`}
              >
                {isTop3 ? medal : i + 1}
              </span>
              <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-[#0c1018]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={characterImage(r.character as GameCharacter)}
                  alt={r.character.name}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/build/${r.character.id}`}
                    className="truncate text-sm font-semibold hover:text-accent"
                  >
                    {r.character.name}
                  </Link>
                  <span className="badge border-border text-[10px] text-zinc-500">
                    {r.character.rarity}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-zinc-500">
                  <span>{sk.name}</span>
                  <span>Power {sk.power}%</span>
                  <span>
                    {sk.kind === "Fisik" ? "ATK" : "MATK"} {sk.atk}
                  </span>
                  <span>{ELEMENT_LABEL[r.character.element] ?? r.character.element}</span>
                  <span>{ROLE_LABEL[r.character.role] ?? r.character.role}</span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#1b2130]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#a97b2c] to-[#f5cb7a]"
                    style={{ width: `${Math.max(2, (score / max) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-xs font-bold tabular-nums text-accent">
                  {rangeMin.toLocaleString("id-ID")}–{rangeMax.toLocaleString("id-ID")}
                </div>
                <div className="text-[9px] tabular-nums text-zinc-500">
                  rata-rata {score.toLocaleString("id-ID")}
                </div>
                <div className="text-[9px] uppercase tracking-wide text-zinc-600">
                  {exactOf(r) ? "varians resmi" : "potensi · est."}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {scored.length > show && (
        <button type="button" onClick={() => setShow(show + 40)} className="btn-ghost w-full">
          Tampilkan lebih banyak ({scored.length - show} tersisa)
        </button>
      )}

      <p className="text-[10px] leading-relaxed text-zinc-600">
        Potensi damage = ATK/MATK level maks (stat dasar ★6 + pohon penuh + senjata grade S) ×
        Power skill tertinggi, tanpa buff situasional, pasif karakter, atau defense musuh.
        Rentang min–maks memakai varians resmi bila ada di datamine (mis. Gamble 25–175%,
        Mischief 50–150%); skill lain memakai perkiraan komunitas 95–105% (kalkulator damage
        gamesimu.jp), bukan angka resmi. Kelemahan +50% dan resistensi −25% bisa disimulasikan
        di tab Damage tiap karakter. Formula resmi ATK vs DEF tidak dipublikasikan, jadi ini
        peringkat potensi, bukan hasil hit final.
      </p>
    </div>
  );
}
