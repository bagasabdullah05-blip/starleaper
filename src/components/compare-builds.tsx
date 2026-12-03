"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  COMPARE_LIMIT,
  clearCompare,
  readCompare,
  removeCompare,
  type CompareSnapshot,
} from "@/lib/compare";
import {
  ELEMENT_LABEL,
  ROLE_LABEL,
  elementColor,
  rarityColor,
  roleColor,
} from "@/lib/characters";

function topDamage(b: CompareSnapshot): number {
  return b.skills[0]?.damage ?? 0;
}

function damageLabel(skill: { damage: number; min?: number; max?: number }): string {
  if (skill.min == null || skill.max == null) return skill.damage.toLocaleString("id-ID");
  return `${skill.min.toLocaleString("id-ID")}–${skill.max.toLocaleString("id-ID")}`;
}

function starsLabel(n: number): string {
  return n === 0 ? "tanpa LB" : `★${n}`;
}

export function CompareBuilds() {
  const [builds, setBuilds] = useState<CompareSnapshot[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setBuilds(readCompare());
    setReady(true);
  }, []);

  const remove = (id: string) => setBuilds(removeCompare(id));
  const clearAll = () => setBuilds(clearCompare());

  if (!ready) {
    return <div className="card p-5 text-sm text-zinc-500">Memuat pembanding...</div>;
  }

  if (builds.length === 0) {
    return (
      <div className="card p-8 text-center">
        <div className="text-3xl">⚖️</div>
        <p className="mt-2 font-semibold">Belum ada build di pembanding</p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-zinc-500">
          Buka karakter, atur level, bintang, panel talenta, senjata dan zirah, lalu tekan
          <span className="text-zinc-300"> “Tambah ke pembanding”</span>. Kamu bisa memasukkan
          beberapa build dari karakter berbeda maupun bintang berbeda.
        </p>
        <Link href="/build" className="btn-primary mt-4 inline-flex">
          Pilih karakter
        </Link>
      </div>
    );
  }

  const ranked = [...builds].sort((a, b) => topDamage(b) - topDamage(a));
  const maxDmg = Math.max(1, ...ranked.map(topDamage));

  const numericRows: {
    label: string;
    value: (b: CompareSnapshot) => number;
    format: (n: number) => string;
  }[] = [
    { label: "Level", value: (b) => b.level, format: (n) => `Lv ${n}` },
    { label: "Bintang", value: (b) => b.stars, format: starsLabel },
    { label: "ATK fisik", value: (b) => b.atk, format: (n) => n.toLocaleString("id-ID") },
    { label: "ATK sihir", value: (b) => b.matk, format: (n) => n.toLocaleString("id-ID") },
    {
      label: "Damage dasar",
      value: (b) => b.baseDamage ?? topDamage(b),
      format: (n) => n.toLocaleString("id-ID"),
    },
    {
      label: "Damage (buff)",
      value: (b) => topDamage(b),
      format: (n) => n.toLocaleString("id-ID"),
    },
    { label: "Panel talenta", value: (b) => b.panels, format: (n) => `${n}/25` },
    { label: "Senjata", value: (b) => b.weaponStage, format: (n) => `+${n}` },
    { label: "Zirah", value: (b) => b.armorTotal, format: (n) => `+${n}` },
    { label: "Pasif aktif", value: (b) => b.passiveCount, format: (n) => `${n} pasif` },
  ];
  const maxByRow = new Map(
    numericRows.map((r) => [r.label, Math.max(...builds.map((b) => r.value(b)))]),
  );
  const bestLabels = new Set(["ATK fisik", "ATK sihir", "Damage dasar", "Damage (buff)"]);

  const buffRows: {
    label: string;
    value: (b: CompareSnapshot) => string;
    numeric: (b: CompareSnapshot) => number;
  }[] = [
    {
      label: "Buff ATK (manual)",
      value: (b) => `+${b.buffAtk ?? 0}%`,
      numeric: (b) => b.buffAtk ?? 0,
    },
    {
      label: "Buff damage (manual)",
      value: (b) => `+${b.buffDmg ?? 0}%`,
      numeric: (b) => b.buffDmg ?? 0,
    },
    {
      label: "WEAK",
      value: (b) => (b.weak ? "+50%" : "—"),
      numeric: (b) => (b.weak ? 50 : 0),
    },
    {
      label: "Total ATK fisik",
      value: (b) => `+${b.totalPatk ?? 0}%`,
      numeric: (b) => b.totalPatk ?? 0,
    },
    {
      label: "Total ATK sihir",
      value: (b) => `+${b.totalMatk ?? 0}%`,
      numeric: (b) => b.totalMatk ?? 0,
    },
    {
      label: "Total damage",
      value: (b) => `+${b.totalDmg ?? 0}%`,
      numeric: (b) => b.totalDmg ?? 0,
    },
  ];
  const totalLabels = new Set(["Total ATK fisik", "Total ATK sihir", "Total damage"]);
  const passiveNames = [
    ...new Set(builds.flatMap((b) => (b.buffs ?? []).map((p) => p.name))),
  ];

  const passiveValue = (b: CompareSnapshot, name: string): string => {
    const p = (b.buffs ?? []).find((x) => x.name === name);
    if (!p) return "—";
    const parts: string[] = [];
    if (p.patk) parts.push(`+${p.patk}% PATK`);
    if (p.matk) parts.push(`+${p.matk}% MATK`);
    if (p.dmg) parts.push(`+${p.dmg}% DMG`);
    if (parts.length === 0) return "—";
    const tier =
      p.tier && p.tierCount ? ` · T${p.tier}/${p.tierCount}` : "";
    const cond = p.conditional ? " · situasional" : "";
    return `${parts.join(" ")}${tier}${cond}`;
  };


  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold">Damage terbaik</div>
            <div className="text-[10px] text-zinc-500">
              {builds.length}/{COMPARE_LIMIT} build · tersimpan di perangkat ini
            </div>
          </div>
          <button type="button" onClick={clearAll} className="btn-ghost !px-3 !py-1.5 !text-xs">
            Hapus semua
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {ranked.map((b) => {
            const dmg = topDamage(b);
            return (
              <div key={b.id} className="flex items-center gap-2.5">
                <div className="relative size-8 shrink-0 overflow-hidden rounded-md bg-[#0c1018]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.image} alt="" className="size-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="truncate font-medium">
                      {b.name}{" "}
                      <span className="text-zinc-500">
                        {starsLabel(b.stars)} · Lv {b.level}
                      </span>
                    </span>
                    <span className="shrink-0 font-bold tabular-nums text-accent">
                      {dmg.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#1b2130]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#a97b2c] to-[#f5cb7a]"
                      style={{ width: `${Math.max(2, (dmg / maxDmg) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="sticky left-0 z-10 bg-[#0e121a] px-3 py-2.5 text-left font-medium">
                Stat
              </th>
              {builds.map((b) => (
                <th key={b.id} className="px-3 py-2.5 text-right font-medium">
                  <span className="block max-w-28 truncate text-foreground">{b.name}</span>
                  <span className="text-[9px] font-normal text-zinc-500">
                    {starsLabel(b.stars)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {numericRows.map((row) => {
              const best = maxByRow.get(row.label) ?? 0;
              return (
                <tr key={row.label} className="border-t border-border/60">
                  <td className="sticky left-0 z-10 bg-[#0e121a] px-3 py-2 text-zinc-400">
                    {row.label}
                  </td>
                  {builds.map((b) => {
                    const val = row.value(b);
                    const isBest = bestLabels.has(row.label) && val === best && builds.length > 1;
                    return (
                      <td
                        key={b.id}
                        className={`px-3 py-2 text-right tabular-nums ${
                          isBest ? "font-bold text-accent" : "text-zinc-200"
                        }`}
                      >
                        {row.format(val)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto">
        <div className="px-3 pt-3">
          <div className="text-sm font-semibold">Buff &amp; pasif</div>
          <div className="text-[10px] text-zinc-500">
            Buff manual, WEAK, dan pasif yang aktif saat build dimasukkan ke pembanding.
          </div>
        </div>
        <table className="mt-2 w-full text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="sticky left-0 z-10 bg-[#0e121a] px-3 py-2.5 text-left font-medium">
                Buff
              </th>
              {builds.map((b) => (
                <th key={b.id} className="px-3 py-2.5 text-right font-medium">
                  <span className="block max-w-28 truncate text-foreground">{b.name}</span>
                  <span className="text-[9px] font-normal text-zinc-500">
                    {starsLabel(b.stars)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {buffRows.map((row) => {
              const best = Math.max(...builds.map((b) => row.numeric(b)));
              return (
                <tr key={row.label} className="border-t border-border/60">
                  <td className="sticky left-0 z-10 bg-[#0e121a] px-3 py-2 text-zinc-400">
                    {row.label}
                  </td>
                  {builds.map((b) => {
                    const val = row.numeric(b);
                    const isBest =
                      totalLabels.has(row.label) && val > 0 && val === best && builds.length > 1;
                    return (
                      <td
                        key={b.id}
                        className={`px-3 py-2 text-right tabular-nums ${
                          isBest ? "font-bold text-accent" : "text-zinc-200"
                        }`}
                      >
                        {row.value(b)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {passiveNames.map((name) => (
              <tr key={`p-${name}`} className="border-t border-border/60">
                <td className="sticky left-0 z-10 max-w-36 bg-[#0e121a] px-3 py-2 text-zinc-400">
                  <span className="line-clamp-2">{name}</span>
                </td>
                {builds.map((b) => {
                  const has = (b.buffs ?? []).some((p) => p.name === name);
                  return (
                    <td
                      key={b.id}
                      className={`px-3 py-2 text-right text-[11px] tabular-nums ${
                        has ? "text-zinc-200" : "text-zinc-600"
                      }`}
                    >
                      {passiveValue(b, name)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {passiveNames.length === 0 && (
          <p className="px-3 pb-3 pt-1 text-[11px] text-zinc-600">
            Tidak ada pasif buff ATK/damage yang aktif pada build ini.
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {builds.map((b) => (
          <div key={b.id} className="card space-y-3 p-4">
            <div className="flex gap-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-[#0c1018]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image} alt={b.name} className="size-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/build/${b.characterId}`}
                      className="block truncate text-sm font-semibold hover:text-accent"
                    >
                      {b.name}
                    </Link>
                    <div className="truncate text-[11px] text-zinc-500">{b.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(b.id)}
                    title="Hapus dari pembanding"
                    className="grid size-6 shrink-0 place-items-center rounded-md border border-border text-zinc-500 transition hover:border-red-500/50 hover:text-red-300"
                  >
                    ×
                  </button>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <span className={`badge ${rarityColor(b.rarity)}`}>{b.rarity}</span>
                  <span className={`badge ${roleColor(b.role)}`}>
                    {ROLE_LABEL[b.role] ?? b.role}
                  </span>
                  <span className={`badge ${elementColor(b.element)}`}>
                    {ELEMENT_LABEL[b.element] ?? b.element}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-border/70 bg-white/[0.02] px-2 py-2">
                <div className="text-[9px] uppercase tracking-wide text-zinc-500">ATK</div>
                <div className="text-sm font-bold tabular-nums text-zinc-200">
                  {b.atk.toLocaleString("id-ID")}
                </div>
              </div>
              <div className="rounded-lg border border-border/70 bg-white/[0.02] px-2 py-2">
                <div className="text-[9px] uppercase tracking-wide text-zinc-500">MATK</div>
                <div className="text-sm font-bold tabular-nums text-zinc-200">
                  {b.matk.toLocaleString("id-ID")}
                </div>
              </div>
              <div className="rounded-lg border border-accent/30 bg-accent/5 px-2 py-2">
                <div className="text-[9px] uppercase tracking-wide text-zinc-500">Damage</div>
                <div className="text-sm font-bold tabular-nums text-accent">
                  {damageLabel(b.skills[0] ?? { damage: 0 })}
                </div>
                <div className="text-[9px] tabular-nums text-zinc-600">
                  rata-rata {topDamage(b).toLocaleString("id-ID")}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wide text-zinc-500">
                Skill teratas
              </div>
              <ul className="mt-1 space-y-1">
                {b.skills.map((s, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 text-[11px] text-zinc-400"
                  >
                    <span className="truncate">
                      {s.name}{" "}
                      <span className="text-zinc-600">
                        {s.kind} · {s.power}%
                      </span>
                    </span>
                    <span className="shrink-0 tabular-nums text-zinc-200">
                      {damageLabel(s)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[10px] text-zinc-500">
              <span className="badge border-border">Lv {b.level}</span>
              <span className="badge border-border">{starsLabel(b.stars)}</span>
              <span className="badge border-border">{b.panels}/25 panel</span>
              <span className="badge border-border">senjata +{b.weaponStage}</span>
              <span className="badge border-border">zirah +{b.armorTotal}</span>
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] leading-relaxed text-zinc-600">
        Pembanding disimpan di localStorage perangkat ini (tanpa akun). Angka memakai level,
        bintang/Limit Break, panel talenta, senjata, zirah, dan pasif yang sedang aktif saat
        build ditambahkan. Simpan build ke server lewat tombol “Kirim Build” bila ingin dibagikan
        ke komunitas.
      </p>
    </div>
  );
}
