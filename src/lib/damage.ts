import kitRaw from "@/data/game/kit.json";
import kitTextRaw from "@/data/game/kit-text.json";
import statsRaw from "@/data/game/stats.json";
import treesRaw from "@/data/game/trees.json";
import charactersRaw from "@/data/characters.json";
import { getCharacter, type GameCharacter } from "@/lib/characters";
import { heroIdFor } from "@/lib/game";

type Any = Record<string, any>;
const kit = kitRaw as Any;
const kitText = kitTextRaw as Any;
const stats = statsRaw as Any;
const trees = treesRaw as Any;

export type DamageVariance = {
  min: number;
  max: number;
  exact: boolean;
};

export const ESTIMATED_VARIANCE: DamageVariance = { min: 95, max: 105, exact: false };

export type SkillDamage = {
  name: string;
  slot: string;
  slotKey: string;
  kind: "physical" | "magic";
  power: number;
  tiers: number[];
  tier: number;
  tierCount: number;
  starTier: boolean;
  at: string[];
  rune: string | null;
  variance: DamageVariance;
};

const SLOT_LABEL: Record<string, string> = {
  Tech: "Teknik",
  Special: "Khusus",
  Support: "Dukungan",
};

function valsOf(o: unknown): Any[] {
  return Object.values((o ?? {}) as Any);
}

function sortedTiers(v: Any | undefined): number[] {
  return Object.entries((v ?? {}) as Any)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([, x]) => Number(x) || 0);
}

function varianceOf(skill: Any): DamageVariance {
  for (const row of valsOf(skill.rows)) {
    if (row.k !== "text") continue;
    const m = String(row.t ?? "").match(
      /varies\s+between\s+(\d+)\s*[–\-~]\s*(\d+)\s*%/i,
    );
    if (m) return { min: Number(m[1]), max: Number(m[2]), exact: true };
  }
  return ESTIMATED_VARIANCE;
}

// Limit Break: trait Lv.2 di 1★, Special Lv.2 di 3★, Special Lv.3 di 5★.
export function tierForStars(stars: number, count: number): number {
  if (count <= 1) return 1;
  if (count === 2) return stars >= 1 ? 2 : 1;
  return stars >= 5 ? 3 : stars >= 3 ? 2 : 1;
}

export function getSkillDamages(heroId: string, stars = 6): SkillDamage[] {
  const ally = kit.allies[heroId];
  if (!ally) return [];
  const out: SkillDamage[] = [];
  for (const s of valsOf(ally.slots)) {
    const skill = kit.skills[String(s["2"])];
    if (!skill) continue;
    const slotKey = String(s["1"]);
    const starTier = slotKey === "Special";
    for (const row of valsOf(skill.rows)) {
      if (row.k !== "physical" && row.k !== "magic") continue;
      const tiers = sortedTiers(row.v);
      const tierCount = tiers.length || 1;
      const tier = starTier ? tierForStars(stars, tierCount) : tierCount;
      out.push({
        name: String(skill.name ?? "Skill"),
        slot: SLOT_LABEL[slotKey] ?? slotKey,
        slotKey,
        kind: row.k,
        power: tiers[tier - 1] ?? tiers[tiers.length - 1] ?? 0,
        tiers,
        tier,
        tierCount,
        starTier,
        at: valsOf(row.at)
          .filter((a: Any) => a["2"] === "element" || a["2"] === "weapon")
          .map((a: Any) => String(a["1"])),
        rune: skill.rune ? String(skill.rune) : null,
        variance: varianceOf(skill),
      });
    }
  }
  return out;
}

export type PassiveBuff = {
  key: string;
  name: string;
  trigger: string;
  patk: number;
  matk: number;
  dmg: number;
  conditional: boolean;
  source: "trait" | "training" | "attached";
  tier: number;
  tierCount: number;
  note: string;
  panel: number | null;
};

const CONDITIONAL = /WEAK|when|after|each|times|HP|critical|combo|ignition|turn|attacking|damage taken|ally|allies/i;

function lineTextOf(
  line: Any,
  stars: number,
): { text: string; tier: number; tierCount: number } {
  if (typeof line === "string") return { text: line, tier: 1, tierCount: 1 };
  const entries = Object.entries((line.v ?? {}) as Any).sort(
    (a, b) => Number(a[0]) - Number(b[0]),
  );
  const tierCount = entries.length || 1;
  const tier = tierForStars(stars, tierCount);
  const value = entries[tier - 1]?.[1] ?? entries[entries.length - 1]?.[1] ?? "";
  return {
    text: String(line.t ?? "").replace("%s", String(value)),
    tier,
    tierCount,
  };
}

function parseModifiers(text: string) {
  const clean = text.replace(/<[^>]+>/g, " ");
  let patk = 0;
  let matk = 0;
  let dmg = 0;
  const statRe = /(increase|decrease|buff|debuff)\s+(PATK|MATK|ATK)\b[^%\d]*([\d.]+)\s*%/gi;
  for (const m of clean.matchAll(statRe)) {
    const negative = /decrease|debuff/i.test(m[1]);
    const val = Number(m[3]) * (negative ? -1 : 1);
    if (m[2].toUpperCase() === "PATK") patk += val;
    else if (m[2].toUpperCase() === "MATK") matk += val;
    else {
      patk += val;
      matk += val;
    }
  }
  const dmgRe = /(increase|decrease)\s+(?:[A-Za-z]+\s+)?damage inflicted by\s*([\d.]+)\s*%/gi;
  for (const m of clean.matchAll(dmgRe)) {
    dmg += Number(m[2]) * (/decrease/i.test(m[1]) ? -1 : 1);
  }
  return { patk, matk, dmg };
}

export function getPassiveBuffs(heroId: string, stars = 6): PassiveBuff[] {
  const ally = kit.allies[heroId];
  if (!ally) return [];
  const out: PassiveBuff[] = [];

  const add = (
    source: PassiveBuff["source"],
    name: string,
    trigger: string,
    text: string,
    meta: { tier: number; tierCount: number; note: string; panel: number | null },
    mode: "merge" | "panel",
  ) => {
    const body = text.replace(/\[[^\]]*\]/g, " ");
    if (/\bally\b|\ballies\b|target attribute|front row|back row/i.test(body)) return;
    const mods = parseModifiers(text);
    if (mods.patk === 0 && mods.matk === 0 && mods.dmg === 0) return;
    const cleanName = String(name ?? "").replace(/<[^>]+>/g, "");
    const key = `${source}:${cleanName}`;
    const conditional = CONDITIONAL.test(trigger) || CONDITIONAL.test(text);
    const entry: PassiveBuff = {
      key,
      name: cleanName,
      trigger,
      patk: mods.patk,
      matk: mods.matk,
      dmg: mods.dmg,
      conditional,
      source,
      ...meta,
    };
    if (mode === "panel") {
      out.push(entry);
      return;
    }
    const existing = out.find((p) => p.key === key && p.panel == null);
    if (existing) {
      existing.patk = Math.max(existing.patk, entry.patk);
      existing.matk = Math.max(existing.matk, entry.matk);
      existing.dmg = Math.max(existing.dmg, entry.dmg);
      existing.conditional = existing.conditional && entry.conditional;
    } else {
      out.push(entry);
    }
  };

  if (ally.trait) {
    const overlay = kitText.allies?.[heroId]?.trait ?? {};
    const traitName = String(overlay.name ?? ally.trait.name ?? "Trait");
    const trigger = String(overlay.trigger ?? ally.trait.trigger ?? "");
    for (const line of valsOf(ally.trait.lines)) {
      const t = lineTextOf(line, stars);
      add(
        "trait",
        traitName,
        trigger,
        t.text,
        { tier: t.tier, tierCount: t.tierCount, note: "", panel: null },
        "merge",
      );
    }
    if (ally.trait.attached) {
      const names = String(
        overlay.attached?.name ?? ally.trait.attached.name ?? "",
      ).replace(/<[^>]+>/g, "");
      for (const line of valsOf(ally.trait.attached.lines)) {
        const t = lineTextOf(line, stars);
        add(
          "attached",
          names,
          String(ally.trait.attached.trigger ?? ""),
          t.text,
          { tier: t.tier, tierCount: t.tierCount, note: "", panel: null },
          "merge",
        );
      }
    }
  }

  const treeId = stats.units[heroId]?.training?.tree;
  const tree = treeId && trees.trees[String(treeId)];
  if (tree) {
    for (const [idx, panel] of Object.entries(tree as Any)) {
      if (!panel.n || panel.e == null) continue;
      const effect = String(trees.effects[panel.e] ?? "");
      const trigger = effect.match(/\[([^\]]+)\]/)?.[1] ?? "";
      const noteParts: string[] = [];
      if (panel.lvl) noteParts.push(`Lv ${panel.lvl}`);
      if (panel.lb) noteParts.push(`LB ${panel.lb}`);
      add(
        "training",
        String(panel.n),
        trigger,
        effect,
        {
          tier: 1,
          tierCount: 1,
          note: noteParts.join(" · "),
          panel: Number(idx),
        },
        "panel",
      );
    }
  }

  return out;
}

export type DamageRow = {
  character: GameCharacter;
  heroId: string;
  atk: number;
  matk: number;
  physPower: number;
  magPower: number;
  physSkill: string;
  magSkill: string;
  physScore: number;
  magScore: number;
  bestScore: number;
  physMin: number;
  physMax: number;
  magMin: number;
  magMax: number;
  bestMin: number;
  bestMax: number;
  physExact: boolean;
  magExact: boolean;
};

export function getDamageRow(character: GameCharacter): DamageRow | null {
  const heroId = heroIdFor(character.id);
  if (!heroId) return null;
  const u = stats.units[heroId];
  if (!u) return null;
  const skills = getSkillDamages(heroId, 6);
  const phys = skills.filter((s) => s.kind === "physical").sort((a, b) => b.power - a.power)[0];
  const mag = skills.filter((s) => s.kind === "magic").sort((a, b) => b.power - a.power)[0];
  const starBonus = 1.1 * 1.1;
  const atk =
    (Number(u.PATK?.["2"] ?? 0) + Number(u.training?.PATK ?? 0) + Number(u.weapon?.PATK ?? 0)) *
    starBonus;
  const matk =
    (Number(u.MATK?.["2"] ?? 0) + Number(u.training?.MATK ?? 0) + Number(u.weapon?.MATK ?? 0)) *
    starBonus;
  const physPower = phys?.power ?? 0;
  const magPower = mag?.power ?? 0;
  const physScore = Math.round((atk * physPower) / 100);
  const magScore = Math.round((matk * magPower) / 100);
  const physVariance = phys?.variance ?? ESTIMATED_VARIANCE;
  const magVariance = mag?.variance ?? ESTIMATED_VARIANCE;
  const bestIsPhys = physScore >= magScore;
  const bestVariance = bestIsPhys ? physVariance : magVariance;
  const bestScore = bestIsPhys ? physScore : magScore;
  return {
    character,
    heroId,
    atk: Math.round(atk),
    matk: Math.round(matk),
    physPower,
    magPower,
    physSkill: phys?.name ?? "—",
    magSkill: mag?.name ?? "—",
    physScore,
    magScore,
    bestScore,
    physMin: Math.round((physScore * physVariance.min) / 100),
    physMax: Math.round((physScore * physVariance.max) / 100),
    magMin: Math.round((magScore * magVariance.min) / 100),
    magMax: Math.round((magScore * magVariance.max) / 100),
    bestMin: Math.round((bestScore * bestVariance.min) / 100),
    bestMax: Math.round((bestScore * bestVariance.max) / 100),
    physExact: physVariance.exact,
    magExact: magVariance.exact,
  };
}

export function getAllDamageRows(): DamageRow[] {
  const rows: DamageRow[] = [];
  for (const c of charactersRaw as { id: string }[]) {
    const ch = getCharacter(c.id);
    if (!ch) continue;
    const row = getDamageRow(ch);
    if (row) rows.push(row);
  }
  return rows;
}
