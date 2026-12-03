"use client";

import {
  useMemo,
  useState,
  type CSSProperties,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { PassiveBuff, SkillDamage } from "@/lib/damage";
import { computeCombat, resolvePassives } from "@/lib/combat";
import type { SheetStats, WeaponData } from "@/lib/game";

const KIND_LABEL: Record<string, string> = {
  physical: "Fisik",
  magic: "Sihir",
};

function rollFactor(seed: number, key: string): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  }
  return ((h >>> 0) + 0.5) / 4294967296;
}

export function DamageTab({
  skills,
  passives,
  enabled,
  setEnabled,
  owned,
  stats,
  weapon,
  weaponStage,
  level,
  stars,
  treeBonus,
  buffAtk,
  setBuffAtk,
  buffDmg,
  setBuffDmg,
  weak,
  setWeak,
}: {
  skills: SkillDamage[];
  passives: PassiveBuff[];
  enabled: Set<string>;
  setEnabled: Dispatch<SetStateAction<Set<string>>>;
  owned: ReadonlySet<number>;
  stats: SheetStats | null;
  weapon: WeaponData | null;
  weaponStage: number;
  level: number;
  stars: number;
  treeBonus: Record<string, number>;
  buffAtk: number;
  setBuffAtk: Dispatch<SetStateAction<number>>;
  buffDmg: number;
  setBuffDmg: Dispatch<SetStateAction<number>>;
  weak: boolean;
  setWeak: Dispatch<SetStateAction<boolean>>;
}) {
  const resolved = useMemo(() => resolvePassives(passives, owned), [passives, owned]);
  const [rollSeed, setRollSeed] = useState(0);
  const [rollOn, setRollOn] = useState(false);
  const combat = useMemo(
    () =>
      computeCombat({
        skills,
        passives: resolved,
        enabled,
        stats,
        weapon,
        weaponStage,
        level,
        stars,
        treeBonus,
        buffAtk,
        buffDmg,
        weak,
      }),
    [
      skills,
      resolved,
      enabled,
      stats,
      weapon,
      weaponStage,
      level,
      stars,
      treeBonus,
      buffAtk,
      buffDmg,
      weak,
    ],
  );

  const { atk, matk, passivePatk, passiveMatk, passiveDmg, rows } = combat;
  const best = rows.length ? Math.max(...rows.map((r) => r.damage)) : 0;

  const sliderStyle = (v: number, max: number) =>
    ({ "--fill": `${(v / max) * 100}%` }) as CSSProperties;

  if (skills.length === 0) {
    return <p className="text-sm text-zinc-500">Data skill damage belum tersedia.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">
            Simulasi buff <span className="text-accent">★{stars}</span>
          </span>
          <span className="text-[11px] text-zinc-500">
            ATK efektif: Fisik <span className="text-zinc-300">{atk}</span> · Sihir{" "}
            <span className="text-zinc-300">{matk}</span>
          </span>
        </div>
        <label className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="w-20 shrink-0">Buff ATK</span>
          <input
            type="range"
            min={0}
            max={300}
            step={5}
            value={buffAtk}
            onChange={(e) => setBuffAtk(Number(e.target.value))}
            className="w-full"
            style={sliderStyle(buffAtk, 300)}
          />
          <span className="w-12 text-right font-bold text-accent">+{buffAtk}%</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="w-20 shrink-0">Buff Damage</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={buffDmg}
            onChange={(e) => setBuffDmg(Number(e.target.value))}
            className="w-full"
            style={sliderStyle(buffDmg, 100)}
          />
          <span className="w-12 text-right font-bold text-accent">+{buffDmg}%</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={weak}
            onChange={(e) => setWeak(e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Serangan kelemahan (WEAK) <span className="text-zinc-500">+50% damage</span>
        </label>
        {(passivePatk !== 0 || passiveMatk !== 0 || passiveDmg !== 0) && (
          <p className="text-[11px] text-accent">
            Pasif aktif:
            {passivePatk !== 0 && ` +${passivePatk}% ATK fisik`}
            {passiveMatk !== 0 && `${passivePatk !== 0 ? " ·" : ""} +${passiveMatk}% ATK sihir`}
            {passiveDmg !== 0 && ` · +${passiveDmg}% damage`}
          </p>
        )}
      </div>

      {resolved.length > 0 && (
        <div className="card space-y-1.5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Pasif karakter</span>
            <span className="text-[10px] text-zinc-500">nilai mengikuti ★{stars}</span>
          </div>
          {resolved.map((p) => {
            const on = enabled.has(p.key);
            const mods: string[] = [];
            if (p.patk) mods.push(`${p.patk > 0 ? "+" : ""}${p.patk}% ATK`);
            if (p.matk) mods.push(`${p.matk > 0 ? "+" : ""}${p.matk}% MATK`);
            if (p.dmg) mods.push(`${p.dmg > 0 ? "+" : ""}${p.dmg}% damage`);
            return (
              <label
                key={`${p.key}-${p.panel ?? "self"}`}
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition ${
                  on ? "border-accent/40 bg-accent/5" : "border-border/70 bg-white/[0.01]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() =>
                    setEnabled((prev) => {
                      const next = new Set(prev);
                      if (next.has(p.key)) next.delete(p.key);
                      else next.add(p.key);
                      return next;
                    })
                  }
                  className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium">{p.name}</span>
                    <span className="badge border-border text-[9px] text-zinc-500">
                      {p.source === "trait"
                        ? "Trait"
                        : p.source === "attached"
                          ? "Skill trait"
                          : "Training"}
                    </span>
                    {p.tierCount > 1 && (
                      <span className="badge border-sky-500/40 bg-sky-500/10 text-[9px] text-sky-300">
                        Lv {p.tier}
                      </span>
                    )}
                    {p.note && (
                      <span className="badge border-border text-[9px] text-zinc-500">
                        {p.note}
                      </span>
                    )}
                    {p.conditional && (
                      <span className="badge border-amber-500/40 bg-amber-500/10 text-[9px] text-amber-300">
                        bersyarat
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-zinc-500">
                    {mods.join(" · ")}
                    {p.trigger ? ` — ${p.trigger}` : ""}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      <div className="card overflow-x-auto">
        <div className="flex items-center justify-between gap-2 px-3 pt-3">
          <span className="text-xs font-semibold text-zinc-300">Damage tiap skill</span>
          <button
            type="button"
            onClick={() => {
              setRollOn(true);
              setRollSeed((s) => s + 1);
            }}
            className="btn-ghost !px-2.5 !py-1 !text-[11px]"
          >
            🎲 {rollOn ? "Roll ulang" : "Simulasi roll"}
          </button>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2.5 text-left font-medium">Skill</th>
              <th className="px-3 py-2.5 text-right font-medium">Power</th>
              <th className="px-3 py-2.5 text-right font-medium">Damage (min–maks)</th>
            </tr>
          </thead>
          <tbody>
            {[...rows]
              .sort((a, b) => b.damage - a.damage)
              .map((r, i) => {
                const sample = Math.round(
                  r.min + (r.max - r.min) * rollFactor(rollSeed, `${r.slotKey}:${r.name}`),
                );
                return (
                  <tr key={i} className="border-t border-border/60">
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium">{r.name}</span>
                        <span className="badge border-border text-[10px] text-zinc-500">
                          {r.slot}
                        </span>
                        <span
                          className={`badge border-[10px] ${
                            r.kind === "physical"
                              ? "border-red-500/30 bg-red-500/10 text-red-300"
                              : "border-sky-500/30 bg-sky-500/10 text-sky-300"
                          }`}
                        >
                          {KIND_LABEL[r.kind]}
                        </span>
                      </div>
                      {r.at.length > 0 && (
                        <div className="mt-0.5 text-[10px] text-zinc-600">
                          {r.at.join(" · ")}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-300">
                      <div className="font-semibold">{r.power}%</div>
                      {r.starTier && r.tierCount > 1 && (
                        <div
                          className="text-[9px] text-zinc-600"
                          title={`Tier: ${r.tiers.join(" → ")}`}
                        >
                          Lv {r.tier}/{r.tierCount}
                        </div>
                      )}
                    </td>
                    <td
                      className={`px-3 py-2 text-right tabular-nums ${
                        r.damage === best ? "text-accent" : "text-zinc-200"
                      }`}
                    >
                      <div className="font-bold">
                        {r.min.toLocaleString("id-ID")}–{r.max.toLocaleString("id-ID")}
                      </div>
                      {rollOn ? (
                        <div className="text-[10px] font-semibold text-accent">
                          roll: {sample.toLocaleString("id-ID")}
                        </div>
                      ) : (
                        <div className="text-[9px] text-zinc-600">
                          rata-rata {r.damage.toLocaleString("id-ID")}
                        </div>
                      )}
                      <div className="text-[9px] text-zinc-600">
                        {r.variance.exact
                          ? `varians resmi ${r.variance.min}–${r.variance.max}%`
                          : `varians est. ${r.variance.min}–${r.variance.max}%`}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <p className="text-[10px] leading-relaxed text-zinc-600">
        Damage dibagi dalam rentang min–maks karena hasil hit tidak pernah fixed. Skill dengan
        varians resmi di datamine memakai rentang aslinya (mis. Gamble 25–175%, Mischief
        50–150%); skill lain memakai rentang perkiraan komunitas 95–105% (kalkulator damage
        gamesimu.jp), bukan angka resmi. Angka rata-rata = ATK efektif × Power skill × buff
        manual × pasif tercentang × aturan kelemahan +50% (resisten −25% belum dihitung).
        Bintang mengikuti Limit Break: trait Lv 2 di ★1, Special Lv 2 di ★3, Special Lv 3 di
        ★5, dan stat dasar +10% di ★4 serta ★6. Rank training mengikuti panel yang kamu tandai.
        Formula resmi ATK vs DEF musuh tidak dipublikasikan, jadi rentang ini adalah{" "}
        <span className="text-zinc-400">potensi damage</span>, bukan hasil hit final.
      </p>
    </div>
  );
}
