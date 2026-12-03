import type { SheetStats, WeaponData } from "@/lib/game";
import type { PassiveBuff, SkillDamage } from "@/lib/damage";
import { MAX_LEVEL } from "@/lib/level";

export type TreeBonus = Record<string, number>;

export function starMultiplier(stars: number): number {
  return (stars >= 4 ? 1.1 : 1) * (stars >= 6 ? 1.1 : 1);
}

export function statAt(lv1: number, max: number, level: number, stars: number): number {
  const raw = lv1 + ((max - lv1) * (level - 1)) / (MAX_LEVEL - 1);
  return Math.round(raw * starMultiplier(stars));
}

export function resolvePassives(
  passives: PassiveBuff[],
  owned: ReadonlySet<number>,
): PassiveBuff[] {
  const out = new Map<string, PassiveBuff>();
  for (const p of passives) {
    if (p.panel != null && !owned.has(p.panel)) continue;
    const prev = out.get(p.key);
    if (!prev) {
      out.set(p.key, { ...p });
      continue;
    }
    prev.patk = Math.max(prev.patk, p.patk);
    prev.matk = Math.max(prev.matk, p.matk);
    prev.dmg = Math.max(prev.dmg, p.dmg);
    prev.conditional = prev.conditional && p.conditional;
  }
  return [...out.values()];
}

export function effectiveStats({
  stats,
  weapon,
  weaponStage,
  level,
  stars,
  treeBonus,
}: {
  stats: SheetStats | null;
  weapon: WeaponData | null;
  weaponStage: number;
  level: number;
  stars: number;
  treeBonus: TreeBonus;
}) {
  const patkRow = stats?.rows.find((r) => r.label === "ATK Fisik");
  const matkRow = stats?.rows.find((r) => r.label === "ATK Sihir");
  const atk =
    (patkRow ? statAt(patkRow.lv1, patkRow.max, level, stars) : 0) +
    (treeBonus.PATK ?? 0) +
    (weapon?.stages[weaponStage]?.atk ?? 0);
  const matk =
    (matkRow ? statAt(matkRow.lv1, matkRow.max, level, stars) : 0) +
    (treeBonus.MATK ?? 0) +
    (weapon?.stages[weaponStage]?.matk ?? 0);
  return { atk, matk };
}

export type CombatRow = SkillDamage & {
  base: number;
  damage: number;
  min: number;
  max: number;
};

export function computeCombat({
  skills,
  passives,
  enabled,
  stats,
  weapon,
  weaponStage,
  level,
  stars,
  treeBonus,
  buffAtk = 0,
  buffDmg = 0,
  weak = false,
}: {
  skills: SkillDamage[];
  passives: PassiveBuff[];
  enabled: ReadonlySet<string>;
  stats: SheetStats | null;
  weapon: WeaponData | null;
  weaponStage: number;
  level: number;
  stars: number;
  treeBonus: TreeBonus;
  buffAtk?: number;
  buffDmg?: number;
  weak?: boolean;
}) {
  const { atk, matk } = effectiveStats({
    stats,
    weapon,
    weaponStage,
    level,
    stars,
    treeBonus,
  });

  const active = passives.filter((p) => enabled.has(p.key));
  const passivePatk = active.reduce((sum, p) => sum + Math.max(0, p.patk), 0);
  const passiveMatk = active.reduce((sum, p) => sum + Math.max(0, p.matk), 0);
  const passiveDmg = active.reduce((sum, p) => sum + Math.max(0, p.dmg), 0);

  const multFor = (kind: "physical" | "magic") =>
    (1 + (buffAtk + (kind === "physical" ? passivePatk : passiveMatk)) / 100) *
    (1 + (buffDmg + passiveDmg) / 100) *
    (weak ? 1.5 : 1);

  const rows: CombatRow[] = skills.map((s) => {
    const base = s.kind === "physical" ? atk : matk;
    const raw = base * (s.power / 100) * multFor(s.kind);
    const variance = s.variance ?? { min: 90, max: 110, exact: false };
    return {
      ...s,
      base,
      damage: Math.round(raw),
      min: Math.round((raw * variance.min) / 100),
      max: Math.round((raw * variance.max) / 100),
    };
  });

  return { atk, matk, passivePatk, passiveMatk, passiveDmg, rows };
}
