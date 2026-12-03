"use client";

import Link from "next/link";
import { useState, useMemo, type CSSProperties } from "react";
import type { ArmorData, KitData, SheetStats, TreeData, WeaponData } from "@/lib/game";
import type { PassiveBuff, SkillDamage } from "@/lib/damage";
import { MAX_LEVEL, MAX_STARS, ascensionLabel } from "@/lib/level";
import { computeCombat, resolvePassives, starMultiplier, statAt } from "@/lib/combat";
import { addCompare } from "@/lib/compare";
import { characterImage, type GameCharacter } from "@/lib/characters";
import { TreeTab } from "@/components/tree-tab";
import { DamageTab } from "@/components/damage-tab";

type Tabs = "profil" | "kit" | "damage" | "talenta" | "perlengkapan";

const TAB_LABEL: Record<Tabs, string> = {
  profil: "Profil",
  kit: "Kit",
  damage: "Damage",
  talenta: "Talenta",
  perlengkapan: "Gear",
};

const STAT_TOKEN: Record<string, string> = {
  ATK: "PATK",
  MATK: "MATK",
  DEF: "PDEF",
  MDEF: "MDEF",
  HP: "HP",
};

function EffectList({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-1.5 space-y-1 text-xs text-zinc-400">
      {items.map((e, i) => (
        <li key={i} className="flex gap-1.5">
          <span className="mt-0.5 text-accent/60">•</span>
          <span>{e}</span>
        </li>
      ))}
    </ul>
  );
}

function KitTab({ kit }: { kit: KitData | null }) {
  if (!kit) return <p className="text-sm text-zinc-500">Kit belum tersedia.</p>;
  return (
    <div className="space-y-2.5">
      {kit.normalAttack && (
        <div className="card p-4 text-sm">
          <span className="font-semibold">Serangan Normal</span>
          <p className="mt-1 text-xs text-zinc-400">{kit.normalAttack}</p>
        </div>
      )}
      {kit.slots.map((s, i) => (
        <div key={i} className="card p-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge border-border bg-white/[0.03] text-zinc-400">{s.label}</span>
            <span className="font-semibold">{s.name}</span>
            {s.rune && (
              <span className="badge border-accent/40 bg-accent/10 text-accent">{s.rune}</span>
            )}
          </div>
          {s.desc && <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{s.desc}</p>}
          {s.trigger && <p className="mt-1 text-xs text-zinc-400">Pemicu: {s.trigger}</p>}
          {s.uses && <p className="mt-0.5 text-[11px] text-zinc-500">{s.uses}</p>}
          <EffectList items={s.effects} />
        </div>
      ))}
      {kit.leader && (
        <div className="card border-sky-500/25 p-4 text-sm">
          <span className="font-semibold text-sky-300">Skill Pemimpin</span>
          <p className="mt-1 text-xs text-zinc-400">Pemicu: {kit.leader.trigger}</p>
          <EffectList items={kit.leader.lines} />
        </div>
      )}
      {kit.trait && (
        <div className="card border-amber-500/25 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-amber-300">Trait: {kit.trait.name}</span>
            {kit.trait.uses && (
              <span className="badge border-border text-zinc-400">{kit.trait.uses}</span>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-400">Pemicu: {kit.trait.trigger}</p>
          <EffectList items={kit.trait.lines} />
          {kit.trait.attached && (
            <div className="mt-2.5 border-t border-border pt-2.5">
              <span className="text-xs font-semibold">{kit.trait.attached.name}</span>
              <p className="text-xs text-zinc-400">Pemicu: {kit.trait.attached.trigger}</p>
              <EffectList items={kit.trait.attached.lines} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const STAT_KEY: Record<string, string> = {
  HP: "HP",
  "ATK Fisik": "PATK",
  "ATK Sihir": "MATK",
  "DEF Fisik": "PDEF",
  "DEF Sihir": "MDEF",
};

function ProfilTab({
  stats,
  level,
  stars,
  treeBonus,
}: {
  stats: SheetStats | null;
  level: number;
  stars: number;
  treeBonus: Record<string, number>;
}) {
  if (!stats) return <p className="text-sm text-zinc-500">Stat belum tersedia.</p>;
  const mult = starMultiplier(stars);
  const at = (r: { label: string; lv1: number; max: number }) =>
    statAt(r.lv1, r.max, level, stars) + (treeBonus[STAT_KEY[r.label]] ?? 0);
  const maxStar = (r: { max: number }) => Math.round(r.max * mult);
  const withTree = (r: { max: number; tree: number }) =>
    Math.round(r.max * mult) + (r.tree - r.max);
  const full = (r: { max: number; tree: number; outfitted: number }) => {
    const gearAdd = r.outfitted / 1.3 - r.tree;
    return Math.round((Math.round(r.max * mult) + (r.tree - r.max) + gearAdd) * 1.3);
  };
  return (
    <div className="space-y-3">
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2.5 text-left font-medium">Stat</th>
              <th className="px-3 py-2.5 text-right font-medium text-accent">Lv {level}</th>
              <th className="px-3 py-2.5 text-right font-medium">Maks</th>
              <th className="px-3 py-2.5 text-right font-medium">+Pohon</th>
              <th className="px-3 py-2.5 text-right font-medium">Lengkap</th>
            </tr>
          </thead>
          <tbody>
            {stats.rows.map((r) => (
              <tr key={r.label} className="border-t border-border/60">
                <td className="px-3 py-2 font-medium">{r.label}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums text-accent">
                  {at(r)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-zinc-200">
                  {maxStar(r)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-zinc-400">
                  {withTree(r)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-zinc-400">
                  {full(r)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-zinc-600">
        Nilai per level adalah perkiraan (interpolasi linier antara Lv 1 dan Lv 50). Kolom Lv
        sudah memakai panel talenta yang kamu tandai. Bonus bintang ★{stars}: stat dasar ×
        {mult.toFixed(2)} (★4 +10%, ★6 +10% lagi). Kolom &ldquo;Lengkap&rdquo; = level maks +
        pohon penuh + gear, dikali bonus 1,3.
      </p>
      <div className="flex flex-wrap gap-2">
        {stats.fixed.map((f) => (
          <span key={f.label} className="card px-3 py-2 text-sm">
            {f.label}: <span className="font-semibold text-accent">{f.grade}</span>
            <span className="text-xs text-zinc-500"> ({f.value})</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Slider({
  value,
  onChange,
  max,
  min = 0,
}: {
  value: number;
  onChange: (v: number) => void;
  max: number;
  min?: number;
}) {
  const fill = ((value - min) / Math.max(1, max - min)) * 100;
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ "--fill": `${fill}%` } as CSSProperties}
      />
      <span className="w-12 text-right text-xs font-bold tabular-nums text-accent">
        {value === 0 && min === 0 ? "—" : `+${value}`}
      </span>
    </div>
  );
}

function GearTab({
  weapon,
  armor,
  weaponStage,
  setWeaponStage,
  armorStages,
  setArmorStage,
  level,
}: {
  weapon: WeaponData | null;
  armor: ArmorData | null;
  weaponStage: number;
  setWeaponStage: (v: number) => void;
  armorStages: Record<string, number>;
  setArmorStage: (key: string, v: number) => void;
  level: number;
}) {
  if (!weapon && !armor) {
    return <p className="text-sm text-zinc-500">Perlengkapan belum tersedia.</p>;
  }
  const ws = weapon?.stages[weaponStage];
  const need = (req: number) => level < req;
  return (
    <div className="space-y-2.5">
      {weapon && ws && (
        <div className="card p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{ws.name}</span>
            <span className="badge border-border text-zinc-400">
              {weapon.type} • {weapon.growth}
            </span>
            {need(ws.req) && (
              <span className="badge border-red-500/40 bg-red-500/10 text-red-300">
                butuh Lv {ws.req}
              </span>
            )}
          </div>
          <div className="mt-3">
            <Slider value={weaponStage} onChange={setWeaponStage} max={8} />
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-zinc-400 sm:grid-cols-5">
            <span>
              Grade <span className="font-semibold text-accent">{ws.grade}</span>
            </span>
            <span>
              Lv{" "}
              <span className={need(ws.req) ? "text-red-300" : "text-zinc-200"}>{ws.req}</span>
            </span>
            <span>
              ATK <span className="text-zinc-200">{ws.atk}</span>
            </span>
            <span>
              MATK <span className="text-zinc-200">{ws.matk}</span>
            </span>
            <span>
              Potch{" "}
              <span className="text-zinc-200">
                {weapon.stages
                  .slice(0, weaponStage + 1)
                  .reduce((a, s) => a + s.potch, 0)
                  .toLocaleString("id-ID")}
              </span>
            </span>
          </div>
        </div>
      )}

      {armor &&
        armor.slots.map((slot) => {
          const stage = armorStages[slot.key] ?? 0;
          const st = stage === 0 ? null : slot.stages[stage - 1];
          return (
            <div key={slot.key} className="card p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{slot.label}</span>
                {st && (
                  <span className="badge border-border text-zinc-400">{st.name}</span>
                )}
                {st && need(st.req) && (
                  <span className="badge border-red-500/40 bg-red-500/10 text-red-300">
                    butuh Lv {st.req}
                  </span>
                )}
              </div>
              <div className="mt-3">
                <Slider value={stage} onChange={(v) => setArmorStage(slot.key, v)} max={8} />
              </div>
              {st && (
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
                  <span>
                    Grade <span className="font-semibold text-accent">{st.grade}</span>
                  </span>
                  <span>
                    Lv{" "}
                    <span className={need(st.req) ? "text-red-300" : "text-zinc-200"}>
                      {st.req}
                    </span>
                  </span>
                  <span>
                    DEF Fisik <span className="text-zinc-200">{st.pdef}</span>
                  </span>
                  <span>
                    DEF Sihir <span className="text-zinc-200">{st.mdef}</span>
                  </span>
                  {st.cost && <span className="text-zinc-500">Biaya: {st.cost}</span>}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}

export function CharacterSheet({
  character,
  kit,
  stats,
  tree,
  weapon,
  armor,
  skillVariants,
  passiveVariants,
  onSave,
  busy,
}: {
  character: GameCharacter;
  kit: KitData | null;
  stats: SheetStats | null;
  tree: TreeData | null;
  weapon: WeaponData | null;
  armor: ArmorData | null;
  skillVariants: SkillDamage[][];
  passiveVariants: PassiveBuff[][];
  onSave: (sel: {
    tree: number[];
    weapon: number;
    armor: Record<string, number>;
    level: number;
    stars: number;
    note: string;
  }) => Promise<boolean>;
  busy: boolean;
}) {
  const [tab, setTab] = useState<Tabs>("profil");
  const [level, setLevel] = useState(50);
  const [stars, setStars] = useState(MAX_STARS);
  const [weaponStage, setWeaponStage] = useState(0);
  const [armorStages, setArmorStages] = useState<Record<string, number>>({
    head: 0,
    body: 0,
    arm: 0,
    leg: 0,
  });
  const [owned, setOwned] = useState<Set<number>>(new Set());
  const [enabled, setEnabled] = useState<Set<string>>(
    () =>
      new Set(
        (passiveVariants[MAX_STARS] ?? [])
          .filter((p) => !p.conditional)
          .map((p) => p.key),
      ),
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [compareMsg, setCompareMsg] = useState<string | null>(null);
  const [buffAtk, setBuffAtk] = useState(0);
  const [buffDmg, setBuffDmg] = useState(0);
  const [weak, setWeak] = useState(false);

  const toggleOwned = (i: number) => {
    setOwned((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  const treeBonus = useMemo(() => {
    const total: Record<string, number> = { HP: 0, PATK: 0, MATK: 0, PDEF: 0, MDEF: 0 };
    if (!tree) return total;
    for (const p of tree.panels) {
      if (!owned.has(p.i) || !p.effect) continue;
      for (const part of p.effect.split(",")) {
        const m = part.trim().match(/^([A-Za-z]+)\s*\+\s*(\d+)$/);
        if (!m) continue;
        const key = STAT_TOKEN[m[1]];
        if (key) total[key] += Number(m[2]);
      }
    }
    return total;
  }, [tree, owned]);

  const skills = skillVariants[stars] ?? [];
  const passives = passiveVariants[stars] ?? [];
  const resolvedPassives = useMemo(
    () => resolvePassives(passives, owned),
    [passives, owned],
  );
  const combat = useMemo(
    () =>
      computeCombat({
        skills,
        passives: resolvedPassives,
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
      resolvedPassives,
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
  const baseCombat = useMemo(
    () =>
      computeCombat({
        skills,
        passives: resolvedPassives,
        enabled,
        stats,
        weapon,
        weaponStage,
        level,
        stars,
        treeBonus,
      }),
    [
      skills,
      resolvedPassives,
      enabled,
      stats,
      weapon,
      weaponStage,
      level,
      stars,
      treeBonus,
    ],
  );

  const addToCompare = () => {
    const top = [...combat.rows]
      .sort((a, b) => b.damage - a.damage)
      .slice(0, 4)
      .map((r) => ({
        name: r.name,
        kind: r.kind === "physical" ? "Fisik" : "Sihir",
        power: r.power,
        damage: r.damage,
        min: r.min,
        max: r.max,
        exact: r.variance.exact,
      }));
    const baseTop = Math.max(...baseCombat.rows.map((r) => r.damage), 0);
    const activeBuffs = resolvedPassives
      .filter((p) => enabled.has(p.key))
      .filter((p) => p.patk !== 0 || p.matk !== 0 || p.dmg !== 0)
      .map((p) => ({
        name: p.name,
        source:
          p.source === "trait"
            ? "Trait"
            : p.source === "attached"
              ? "Skill trait"
              : "Training",
        patk: p.patk,
        matk: p.matk,
        dmg: p.dmg,
        conditional: p.conditional,
        tier: p.tier,
        tierCount: p.tierCount,
        note: p.note,
      }));
    const list = addCompare({
      characterId: character.id,
      name: character.name,
      title: character.title,
      image: characterImage(character, 240),
      rarity: character.rarity,
      role: character.role,
      element: character.element,
      level,
      stars,
      panels: owned.size,
      weaponStage,
      armorTotal: Object.values(armorStages).reduce((a, b) => a + b, 0),
      passiveCount: activeBuffs.length,
      atk: combat.atk,
      matk: combat.matk,
      skills: top,
      buffAtk,
      buffDmg,
      weak,
      buffs: activeBuffs,
      totalPatk: combat.passivePatk + buffAtk,
      totalMatk: combat.passiveMatk + buffAtk,
      totalDmg: combat.passiveDmg + buffDmg,
      baseDamage: baseTop,
      signature: JSON.stringify({
        level,
        stars,
        weaponStage,
        panels: [...owned].sort((a, b) => a - b),
        armor: armorStages,
        passives: [...enabled].sort(),
        buffAtk,
        buffDmg,
        weak,
      }),
    });
    setCompareMsg(
      `Build ★${stars} Lv ${level} masuk pembanding (${list.length}/8).`,
    );
  };

  const tabs: Tabs[] = ["profil", "kit", "damage", "talenta", "perlengkapan"];
  const gearProps = {
    weapon,
    armor,
    weaponStage,
    setWeaponStage,
    armorStages,
    setArmorStage: (k: string, v: number) => setArmorStages((s) => ({ ...s, [k]: v })),
    level,
  };

  const save = async () => {
    setError(null);
    const ok = await onSave({
      tree: tree ? tree.panels.filter((p) => owned.has(p.i)).map((p) => p.i) : [],
      weapon: weaponStage,
      armor: armorStages,
      level,
      stars,
      note,
    });
    if (!ok) setError("Gagal menyimpan build");
  };

  return (
    <div className="space-y-3">
      {/* Bar level & bintang */}
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <label className="flex min-w-[190px] flex-1 items-center gap-2 text-xs text-zinc-400">
          <span className="w-5 font-semibold text-zinc-300">Lv</span>
          <input
            type="range"
            min={1}
            max={MAX_LEVEL}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            className="w-full"
            style={
              { "--fill": `${((level - 1) / (MAX_LEVEL - 1)) * 100}%` } as CSSProperties
            }
          />
          <span className="w-7 text-right text-sm font-bold tabular-nums text-accent">
            {level}
          </span>
        </label>
        <div className="text-[10px] text-zinc-500">{ascensionLabel(level)}</div>
        <div className="flex items-center gap-0.5">
          {Array.from({ length: MAX_STARS + 1 }, (_, n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStars(n)}
              title={n === 0 ? "Belum Limit Break" : `Limit Break ${n}`}
              className={`text-base leading-none transition sm:text-lg ${
                n <= stars
                  ? "text-accent drop-shadow-[0_0_6px_rgba(224,177,92,0.35)]"
                  : "text-zinc-700 hover:text-zinc-500"
              }`}
            >
              ★
            </button>
          ))}
          <span className="ml-1 text-[10px] text-zinc-500">★{stars}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-5 gap-1 rounded-2xl border border-border bg-card/70 p-1 text-sm">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-xl px-1 py-1.5 text-[11px] font-semibold transition sm:px-2 sm:text-sm ${
              tab === t
                ? "bg-gradient-to-b from-[#f5cb7a] to-[#d8a94f] text-black shadow-[0_6px_16px_-8px_rgba(224,177,92,0.7)]"
                : "text-zinc-400 hover:bg-white/5 hover:text-foreground"
            }`}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {tab === "profil" && (
        <ProfilTab stats={stats} level={level} stars={stars} treeBonus={treeBonus} />
      )}
      {tab === "kit" && <KitTab kit={kit} />}
      {tab === "damage" && (
        <DamageTab
          skills={skills}
          passives={passives}
          enabled={enabled}
          setEnabled={setEnabled}
          owned={owned}
          stats={stats}
          weapon={weapon}
          weaponStage={weaponStage}
          level={level}
          stars={stars}
          treeBonus={treeBonus}
          buffAtk={buffAtk}
          setBuffAtk={setBuffAtk}
          buffDmg={buffDmg}
          setBuffDmg={setBuffDmg}
          weak={weak}
          setWeak={setWeak}
        />
      )}
      {tab === "talenta" && (
        <TreeTab tree={tree} owned={owned} toggle={toggleOwned} level={level} stars={stars} />
      )}
      {tab === "perlengkapan" && <GearTab {...gearProps} />}

      {/* Simpan build */}
      <div className="card space-y-3 p-4">
        <div className="section-title">Simpan build</div>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan: role formasi, pasangan tim, dll (opsional)"
          className="field resize-none"
        />
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
          <span className="badge border-accent/30 bg-accent/10 text-accent">Lv {level}</span>
          <span className="badge border-accent/30 bg-accent/10 text-accent">
            {"★".repeat(stars) || "tanpa bintang"}
          </span>
          <span className="badge border-border text-zinc-400">{owned.size} panel</span>
          <span className="badge border-border text-zinc-400">senjata +{weaponStage}</span>
          <span className="badge border-border text-zinc-400">
            zirah +{Object.values(armorStages).reduce((a, b) => a + b, 0)}
          </span>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={save} disabled={busy} className="btn-primary">
            {busy ? "Menyimpan..." : "Kirim Build"}
          </button>
          <button type="button" onClick={addToCompare} className="btn-ghost">
            ＋ Tambah ke pembanding
          </button>
        </div>
        {compareMsg && (
          <p className="text-[11px] text-emerald-300">
            {compareMsg}{" "}
            <Link href="/banding" className="font-semibold text-accent underline">
              Buka pembanding →
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
