import kitRaw from "@/data/game/kit.json";
import kitTextRaw from "@/data/game/kit-text.json";
import treesRaw from "@/data/game/trees.json";
import treeTextRaw from "@/data/game/tree-text.json";
import statsRaw from "@/data/game/stats.json";
import equipmentRaw from "@/data/game/equipment.json";
import weaponRaw from "@/data/game/weapon.json";
import linksRaw from "@/data/game/roster-links.json";
import type { GameCharacter } from "@/lib/characters";

type Any = Record<string, any>;

const valsOf = (o: unknown): Any[] => Object.values((o ?? {}) as Any);

const kit = kitRaw as Any;
const kitText = kitTextRaw as Any;
const trees = treesRaw as Any;
const treeText = treeTextRaw as Any;
const stats = statsRaw as Any;
const equipment = equipmentRaw as Any;
const weaponData = weaponRaw as Any;
const links = linksRaw as Record<string, { heroId: string; name: string }>;

export function heroIdFor(characterId: string): string | null {
  return links[characterId]?.heroId ?? null;
}

const SLOT_LABEL: Record<string, string> = {
  na: "Serangan Normal",
  Tech: "Teknik",
  Special: "Khusus",
  Support: "Dukungan",
};

const STAT_LABEL: Record<string, string> = {
  HP: "HP",
  PATK: "ATK Fisik",
  MATK: "ATK Sihir",
  PDEF: "DEF Fisik",
  MDEF: "DEF Sihir",
  AGI: "SPD",
  HIT: "ACC",
  DODGE: "EVA",
};

const PART_LABEL: Record<string, string> = {
  head: "Kepala",
  body: "Badan",
  arm: "Lengan",
  leg: "Kaki",
};

export const ARMOR_PARTS = ["head", "body", "arm", "leg"] as const;
export const MAX_STAGE = 8;

function vals(v: Any | undefined): string {
  if (!v) return "";
  return Object.values(v).join(" → ");
}

function stripTags(s: string): string {
  return String(s ?? "").replace(/<[^>]+>/g, "");
}

function rowText(r: Any): string {
  switch (r.k) {
    case "physical":
    case "magic": {
      const at = r.at
        ? valsOf(r.at)
            .map((a: Any) =>
              a["2"] === "element" || a["2"] === "weapon"
                ? `${a["2"] === "element" ? "Atribut" : "Senjata"} ${a["1"]}`
                : "",
            )
            .filter(Boolean)
            .join(", ")
        : "";
      const kind = r.k === "magic" ? "sihir" : "fisik";
      return `Serangan ${kind}${r.target ? ` (${r.target})` : ""}: ${vals(r.v)}${at ? ` [${at}]` : ""}${r.hits ? ` • ${r.hits} hit` : ""}`;
    }
    case "heal":
      return `Pulihkan HP: ${vals(r.v)}${r.who ? ` (${r.who})` : ""}${r.revive ? " • bisa membangkitkan" : ""}`;
    case "buff":
    case "debuff":
      return `${r.stat ?? (r.k === "buff" ? "Buff" : "Debuff")}: ${vals(r.v)}${r.chance ? ` ${r.chance}` : ""}`;
    case "drain":
      return `Drain HP: ${vals(r.v)}`;
    default:
      return stripTags(String(r.t ?? ""));
  }
}

function lineText(l: Any): string {
  if (typeof l === "string") return stripTags(l);
  return stripTags(String(l.t ?? "")).replace(
    "%s",
    l.v ? vals(l.v) : "",
  );
}

export type KitSlot = {
  label: string;
  name: string;
  rune: string | null;
  desc: string;
  uses: string | null;
  trigger: string | null;
  effects: string[];
};

export type KitData = {
  normalAttack: string | null;
  slots: KitSlot[];
  trait: {
    name: string;
    trigger: string;
    uses: string | null;
    lines: string[];
    attached: { name: string; trigger: string; lines: string[] } | null;
  } | null;
  leader: { trigger: string; lines: string[] } | null;
};

export function getKit(heroId: string): KitData | null {
  const ally = kit.allies[heroId];
  if (!ally) return null;
  const overlay = kitText.allies?.[heroId] ?? {};

  const slots: KitSlot[] = valsOf(ally.slots).map((s: Any) => {
    const skill = kit.skills[String(s["2"])] ?? kit.skills[s["2"]] ?? null;
    const name = skill ? stripTags(skill.name) : "Tidak diketahui";
    return {
      label: SLOT_LABEL[s["1"]] ?? s["1"],
      name,
      rune: skill?.rune ? String(skill.rune) : null,
      desc: skill ? stripTags(skill.desc) : "",
      uses: s.uses ?? skill?.uses ?? null,
      trigger: s.trigger ?? skill?.trigger ?? null,
      effects: skill ? valsOf(skill.rows).map((r: Any) => rowText(r)) : [],
    };
  });

  let normalAttack: string | null = null;
  if (ally.na) {
    const parts = Object.values(ally.na.parts ?? {}) as Any[];
    const valsList = parts.map((p) => vals(p.v)).filter(Boolean);
    normalAttack = valsList.length
      ? `Nilai serangan: ${valsList.join(" / ")}${ally.na.weapon ? ` • senjata ${ally.na.weapon}` : ""}`
      : null;
  }

  const traitRaw = ally.trait
    ? { ...(ally.trait as Any), ...(overlay.trait ?? {}) }
    : null;
  const trait = traitRaw
    ? {
        name: stripTags(String(traitRaw.name ?? "")),
        trigger: String(traitRaw.trigger ?? ""),
        uses: traitRaw.uses ?? null,
        lines: valsOf(traitRaw.lines).map((l: Any) => lineText(l)),
        attached: traitRaw.attached
          ? {
              name: stripTags(String(traitRaw.attached.name ?? "")),
              trigger: String(traitRaw.attached.trigger ?? ""),
              lines: valsOf(traitRaw.attached.lines).map((l: Any) =>
                lineText(l),
              ),
            }
          : null,
      }
    : null;

  const leaderRaw = ally.leader ? { ...(ally.leader as Any), ...(overlay.leader ?? {}) } : null;
  const leader = leaderRaw
    ? {
        trigger: String(leaderRaw.trigger ?? ""),
        lines: valsOf(leaderRaw.lines).map((l: Any) => lineText(l)),
      }
    : null;

  return { normalAttack, slots, trait, leader };
}

export type StatRow = { label: string; lv1: number; max: number; tree: number; outfitted: number };
export type SheetStats = { rows: StatRow[]; fixed: { label: string; grade: string; value: number }[] };

export function getStats(heroId: string): SheetStats | null {
  const u = stats.units[heroId];
  if (!u) return null;
  const partTotal: Record<string, number> = { PDEF: 0, MDEF: 0 };
  for (const p of ARMOR_PARTS) {
    const g = equipment.growth[p]?.[String(MAX_STAGE)];
    if (g) {
      partTotal.PDEF += Number(g["1"] ?? 0);
      partTotal.MDEF += Number(g["2"] ?? 0);
    }
  }
  const tr = u.training ?? {};
  const rows: StatRow[] = (["HP", "PATK", "MATK", "PDEF", "MDEF"] as const).map((s) => {
    const lv1 = Number(u[s]?.["1"] ?? 0);
    const max = Number(u[s]?.["2"] ?? 0);
    const treeAdd = Number(tr[s] ?? 0);
    const gearAdd = s === "PATK" || s === "MATK" ? Number(u.weapon?.PATK ?? 0) : partTotal[s] ?? 0;
    return {
      label: STAT_LABEL[s],
      lv1,
      max,
      tree: max + treeAdd,
      outfitted: Math.round((max + treeAdd + gearAdd) * 1.3),
    };
  });
  const gradeRamp: Record<number, string> = {
    60: "E", 63: "E+", 66: "D", 69: "D+", 72: "C", 75: "C+",
    78: "B", 81: "B+", 84: "A", 87: "A+", 90: "S",
  };
  const fixed = ([
    ["SPD", "AGI"],
    ["ACC", "HIT"],
    ["EVA", "DODGE"],
  ] as const).map(([label, key]) => ({
    label,
    grade: gradeRamp[Number(u[key])] ?? "-",
    value: Number(u[key] ?? 0),
  }));
  return { rows, fixed };
}

export type TreePanel = {
  i: number;
  x: number;
  y: number;
  par: number | null;
  name: string;
  effect: string | null;
  unlock: string | null;
  uses: string | null;
  mats: string[];
};

export type TreeData = {
  treeId: string;
  panels: TreePanel[];
};

const STAT_NODE_LABEL: Record<string, string> = {
  body: "Panel Tubuh",
  off: "Panel Serang",
  def: "Panel Tahan",
};

export function getTree(heroId: string): TreeData | null {
  const u = stats.units[heroId];
  const treeId = u?.training?.tree ? String(u.training.tree) : null;
  if (!treeId || !trees.trees[treeId]) return null;
  const raw = trees.trees[treeId] as Any;
  const panels: TreePanel[] = Object.entries(raw).map(([idx, p]: [string, Any]) => {
    const i = Number(idx);
    let name = "";
    let effect: string | null = null;
    if (p.n) {
      name = String(p.n);
      effect = p.e != null ? stripTags(String(trees.effects[p.e] ?? "")) : null;
    } else if (p.k) {
      name = STAT_NODE_LABEL[p.k] ?? p.k;
      effect = p.sb ? String(p.sb) : null;
    } else if (p.t && treeText.types[p.t]) {
      name = String(treeText.types[p.t].name ?? "Panel");
      effect = p.e != null && trees.effects[p.e] ? stripTags(String(trees.effects[p.e])) : treeText.types[p.t].effect ? stripTags(String(treeText.types[p.t].effect)) : null;
    } else if (p.t && trees.effects?.[p.t]) {
      effect = stripTags(String(trees.effects[p.t]));
      name = "Panel";
    } else {
      name = `Panel ${p.t ?? i}`;
      if (p.e != null) effect = stripTags(String(trees.effects[p.e] ?? ""));
    }
    const unlockParts: string[] = [];
    if (p.lvl) unlockParts.push(`Level ${p.lvl}`);
    if (p.lb) unlockParts.push(`Limit Break ${p.lb}`);
    const mats = p.m != null
      ? valsOf(trees.mats[p.m]).map((m: Any) => `${m["1"]} ×${m["2"]}`)
      : [];
    return {
      i,
      x: Number(p.x),
      y: Number(p.y),
      par: p.par != null ? Number(p.par) : null,
      name,
      effect,
      unlock: unlockParts.length ? unlockParts.join(" • ") : null,
      uses: p.u != null ? `Pakai ×${p.u}` : null,
      mats,
    };
  });
  panels.sort((a, b) => a.i - b.i);
  return { treeId, panels };
}

export type WeaponStage = {
  lvl: number;
  grade: string;
  req: number;
  potch: number;
  atk: number;
  matk: number;
  name: string;
};

export type WeaponData = {
  type: string;
  growth: string;
  stages: WeaponStage[];
};

export function getWeapon(heroId: string): WeaponData | null {
  const w = stats.units[heroId]?.weapon;
  if (!w) return null;
  const type = String(w.type);
  const growth = String(w.growth);
  const names: Any = w.names ?? {};
  const renameAt: number[] = weaponData.renameAt ?? [1, 5, 9];
  const stages: WeaponStage[] = [];
  for (let s = 0; s <= MAX_STAGE; s++) {
    const lv = weaponData.levels?.[s] ?? {};
    const g = weaponData.growth?.[growth]?.[s] ?? { atk: 0, matk: 0 };
    let name = "";
    for (let j = renameAt.length - 1; j >= 0; j--) {
      if (s + 1 >= renameAt[j]) {
        name = String(names[String(j + 1)] ?? "");
        break;
      }
    }
    stages.push({
      lvl: s,
      grade: String(lv.grade ?? "-"),
      req: Number(lv.req ?? 0),
      potch: Number(lv.potch ?? 0),
      atk: Number(g.atk ?? 0),
      matk: Number(g.matk ?? 0),
      name,
    });
  }
  return { type, growth, stages };
}

export type ArmorSlot = {
  key: string;
  label: string;
  stages: { grade: string; req: number; name: string; pdef: number; mdef: number; cost: string }[];
};

export type ArmorData = {
  slots: ArmorSlot[];
};

export function getArmor(heroId: string): ArmorData | null {
  const a = equipment.allies[heroId];
  if (!a) return null;
  const slots: ArmorSlot[] = ARMOR_PARTS.map((p) => {
    const sub = equipment.subtypes[String(a[p])] ?? {};
    const standard: Any = sub.standard ?? {};
    const stages = [];
    for (let s = 1; s <= MAX_STAGE; s++) {
      const st = standard[String(s)] ?? {};
      const g = equipment.growth[p]?.[String(s)] ?? { "1": 0, "2": 0 };
      const costs = valsOf(st["2"])
        .map((c: Any) => `${c["1"]} ×${c["2"]}`)
        .join(", ");
      stages.push({
        grade: String(equipment.grades[String(s)] ?? "-"),
        req: Number(equipment.levels[String(s)] ?? 0),
        name: String(st["1"] ?? "—"),
        pdef: Number(g["1"] ?? 0),
        mdef: Number(g["2"] ?? 0),
        cost: costs,
      });
    }
    return { key: p, label: `${PART_LABEL[p]} (${sub.label ?? p})`, stages };
  });
  return { slots };
}

export function getSheetData(character: GameCharacter) {
  const heroId = heroIdFor(character.id);
  if (!heroId) return { heroId: null, kit: null, stats: null, tree: null, weapon: null, armor: null };
  return {
    heroId,
    kit: getKit(heroId),
    stats: getStats(heroId),
    tree: getTree(heroId),
    weapon: getWeapon(heroId),
    armor: getArmor(heroId),
  };
}

export function summarizeBuildData(dataJson: string | null): string | null {
  if (!dataJson) return null;
  try {
    const d = JSON.parse(dataJson);
    const parts: string[] = [];
    if (d.level != null) parts.push(`Lv ${d.level}`);
    if (d.stars != null) parts.push("★".repeat(Math.max(0, Number(d.stars))) || "tanpa bintang");
    if (d.weapon != null) parts.push(`Senjata +${d.weapon}`);
    if (d.armor) {
      const total = ARMOR_PARTS.reduce((acc, p) => acc + Number(d.armor[p] ?? 0), 0);
      parts.push(`Zirah total +${total}`);
    }
    if (d.tree?.length) parts.push(`Talenta ${d.tree.length}/25`);
    if (d.note) parts.push(d.note);
    return parts.join(" • ") || null;
  } catch {
    return null;
  }
}
