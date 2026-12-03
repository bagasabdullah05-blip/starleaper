import charactersRaw from "@/data/characters.json";
import kitRaw from "@/data/game/kit.json";
import kitTextRaw from "@/data/game/kit-text.json";
import linksRaw from "@/data/game/roster-links.json";
import statsRaw from "@/data/game/stats.json";
import treesRaw from "@/data/game/trees.json";
import type { GameCharacter } from "@/lib/characters";

type Any = Record<string, any>;

const kit = kitRaw as Any;
const kitText = kitTextRaw as Any;
const stats = statsRaw as Any;
const trees = treesRaw as Any;
const links = linksRaw as Record<string, { heroId: string; name: string }>;
const characters = charactersRaw as GameCharacter[];

export type BuffSource = "leader" | "skill" | "trait" | "training";

export type BuffContribution = {
  source: BuffSource;
  sourceName: string;
  score: number;
  value: number;
  stage?: number;
  stats: string[];
  scope: number;
  text: string;
};

export type BufferEntry = {
  character: GameCharacter;
  heroId: string;
  score: number;
  contributions: BuffContribution[];
};

const STAGE_PERCENT = [0, 7, 15, 22, 28, 35];

const JAPANESE_LINES: Record<string, string> = {
  "指定属性の味方の攻撃力が20%上昇":
    "Increase ATK of target attribute allies by 20%",
  "指定属性の味方の攻撃力&物防が16%上昇":
    "Increase ATK & PDEF of target attribute allies by 16%",
};

function stripTags(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lineText(line: Any): string {
  if (typeof line === "string") return line;
  const values = Object.values((line?.v ?? {}) as Any);
  const last = values[values.length - 1] ?? "";
  return String(line?.t ?? "").replace("%s", String(last));
}

function stagePercent(stage: number): number {
  const i = Math.max(0, Math.min(5, Math.round(stage)));
  return STAGE_PERCENT[i] ?? STAGE_PERCENT[STAGE_PERCENT.length - 1];
}

function scopeOf(target: string): number {
  const s = target.toLowerCase();
  if (/all allies|^all allies$|^all$|party/.test(s)) return 1;
  if (
    /one ally|target ally|ally in front|ally in back|ally behind|ally in front or behind|that ally|the ally behind/.test(
      s,
    )
  ) {
    return 0.45;
  }
  if (/row|front|back|column/.test(s)) {
    return /attribute|tag/.test(s) ? 0.55 : 0.7;
  }
  if (
    /target attribute|matching tag|specified tag|specified attribute|same attribute|same tag/.test(
      s,
    )
  ) {
    return 0.75;
  }
  if (/^(self|single)$/.test(s.trim()) || /self/.test(s)) return 0;
  return 0.75;
}

function statWeight(raw: string): { weight: number; labels: string[] } {
  const s = raw.toLowerCase();
  if (/basic stats|all stats/.test(s)) {
    return { weight: 1.2, labels: ["semua stat"] };
  }
  const labels: string[] = [];
  let weight = 0;
  const entries: [string, number, string][] = [
    ["patk", 1, "PATK"],
    ["matk", 1, "MATK"],
    ["atk", 1, "ATK"],
    ["pdef", 0.35, "PDEF"],
    ["mdef", 0.35, "MDEF"],
    ["def", 0.35, "DEF"],
    ["hp", 0.45, "HP"],
    ["spd", 0.5, "SPD"],
    ["agi", 0.5, "SPD"],
  ];
  for (const [token, value, label] of entries) {
    if (new RegExp(`\\b${token}\\b`).test(s) && !labels.includes(label)) {
      weight += value;
      labels.push(label);
    }
  }
  return { weight, labels };
}

type ParsedLine = {
  value: number;
  stage?: number;
  stats: string[];
  scope: number;
  text: string;
  weight: number;
};

function parseLine(raw: string): ParsedLine[] {
  const normalized = (JAPANESE_LINES[raw.trim()] ?? raw).replace(
    /\{\{[^|{}]+\|([^{}]*)\}\}/g,
    (_, options: string) => {
      const parts = options.split("|");
      return parts[parts.length - 1] ?? "";
    },
  );
  const segments = normalized
    .split(/<br\s*\/?>|;|\n/i)
    .map(stripTags)
    .filter(Boolean);
  const out: ParsedLine[] = [];

  for (const segment of segments) {
    const percent = segment.match(
      /increase\s+(.+?)\s+of\s+(.+?)\s+by\s+([\d.]+)\s*%/i,
    );
    if (percent) {
      const stat = statWeight(percent[1]);
      if (stat.weight > 0) {
        out.push({
          value: Number(percent[3]),
          stats: stat.labels,
          scope: scopeOf(percent[2]),
          text: segment,
          weight: stat.weight,
        });
      }
      continue;
    }

    const targetPercent = segment.match(
      /increase\s+(?:\d+\s+)?target ally\s+(.+?)\s+by\s+([\d.]+)\s*%/i,
    );
    if (targetPercent) {
      const stat = statWeight(targetPercent[1]);
      if (stat.weight > 0) {
        out.push({
          value: Number(targetPercent[2]),
          stats: stat.labels,
          scope: 0.45,
          text: segment,
          weight: stat.weight,
        });
      }
      continue;
    }

    const stagePhrase = segment.match(
      /increase\s+(?:the\s+)?(.+?)\s+of\s+(.+?)\s+by\s+(\d+)\s+(?:stages?|levels?)/i,
    );
    if (stagePhrase) {
      const stat = statWeight(stagePhrase[1]);
      const amount = Number(stagePhrase[3]);
      if (stat.weight > 0 && amount > 0) {
        out.push({
          value: stagePercent(amount),
          stage: amount,
          stats: stat.labels,
          scope: scopeOf(stagePhrase[2]),
          text: segment,
          weight: stat.weight,
        });
      }
      continue;
    }

    const stageAfter = segment.match(
      /buff\s*\(\+(\d+)\)\s+([A-Za-z&\s]+?)\s+of\s+(.+)$/i,
    );
    if (stageAfter) {
      const stat = statWeight(stageAfter[2]);
      const amount = Number(stageAfter[1]);
      if (stat.weight > 0 && amount > 0) {
        out.push({
          value: stagePercent(amount),
          stage: amount,
          stats: stat.labels,
          scope: scopeOf(stageAfter[3]),
          text: segment,
          weight: stat.weight,
        });
      }
      continue;
    }

    const stageAndAlly = segment.match(
      /buff\s+(?:your\s+)?([A-Za-z&\s]+?)\s*\(\+(\d+)\)\s+and\s+that\s+of\s+(.+)$/i,
    );
    if (stageAndAlly) {
      const stat = statWeight(stageAndAlly[1]);
      const amount = Number(stageAndAlly[2]);
      if (stat.weight > 0 && amount > 0) {
        out.push({
          value: stagePercent(amount),
          stage: amount,
          stats: stat.labels,
          scope: scopeOf(stageAndAlly[3]),
          text: segment,
          weight: stat.weight,
        });
      }
      continue;
    }

    const stage = segment.match(
      /buff\s+([A-Za-z&\s]+?)\s*\(\+(\d+)\)\s+of\s+(.+)$/i,
    );
    if (stage) {
      const stat = statWeight(stage[1]);
      const amount = Number(stage[2]);
      if (stat.weight > 0 && amount > 0) {
        out.push({
          value: stagePercent(amount),
          stage: amount,
          stats: stat.labels,
          scope: scopeOf(stage[3]),
          text: segment,
          weight: stat.weight,
        });
      }
    }
  }

  return out;
}

function triggerFactor(trigger: string, text: string): number {
  let factor = 0.8;
  if (/at all times/i.test(trigger)) factor = 1;
  else if (/during battle|start of a battle|start of battle/i.test(trigger)) factor = 0.9;
  else if (/when|after|each|every|combo|critical|hp|hit|ko|turn|buff/i.test(trigger)) {
    factor = 0.7;
  }
  if (/chance|for each/i.test(text)) factor *= 0.8;
  return factor;
}

function addContribution(
  list: BuffContribution[],
  parsed: ParsedLine,
  source: BuffSource,
  sourceName: string,
  factor: number,
) {
  if (!parsed.scope || parsed.value <= 0) return;
  const { weight, ...rest } = parsed;
  list.push({
    ...rest,
    source,
    sourceName,
    score: parsed.value * parsed.scope * factor * weight,
  });
}

function mergeTraining(list: BuffContribution[]): BuffContribution[] {
  const best = new Map<string, BuffContribution>();
  const out: BuffContribution[] = [];
  for (const item of list) {
    if (item.source !== "training") {
      out.push(item);
      continue;
    }
    const key = `${item.sourceName}|${[...item.stats].sort().join("+")}`;
    const prev = best.get(key);
    if (!prev) {
      best.set(key, item);
      out.push(item);
    } else if (item.score > prev.score) {
      Object.assign(prev, item);
    }
  }
  return out;
}

export function getBufferEntries(): BufferEntry[] {
  const byHero = new Map<string, GameCharacter>();
  for (const character of characters) {
    const link = links[character.id];
    if (link) byHero.set(link.heroId, character);
  }

  const entries: BufferEntry[] = [];

  for (const [heroId, ally] of Object.entries(kit.allies as Any)) {
    const character = byHero.get(heroId);
    if (!character) continue;
    const overlay = kitText.allies?.[heroId] ?? {};
    const contributions: BuffContribution[] = [];

    if (ally.leader) {
      const leader = { ...ally.leader, ...(overlay.leader ?? {}) };
      for (const line of Object.values((leader.lines ?? {}) as Any)) {
        for (const parsed of parseLine(lineText(line))) {
          addContribution(contributions, parsed, "leader", "Leader", 1);
        }
      }
    }

    const supportSlots = Object.values((ally.slots ?? {}) as Any).filter(
      (slot: Any) => slot["1"] === "Support",
    );
    for (const support of supportSlots) {
      const skill = kit.skills[String(support["2"])];
      if (!skill) continue;
      const skillName = stripTags(
        kitText.skills?.[String(support["2"])]?.name ?? skill.name ?? "Skill Dukungan",
      );
      for (const row of Object.values((skill.rows ?? {}) as Any)) {
        if (row.k !== "buff") continue;
        const rawStats = Array.isArray(row.stat)
          ? Object.values(row.stat)
          : [row.stat];
        const stat = statWeight(rawStats.join(" "));
        const stage = Math.max(
          ...Object.values((row.v ?? {}) as Any).map(
            (v) => Number(String(v).replace("%", "")) || 0,
          ),
        );
        const target = String(skill.target ?? "");
        const scope = target ? scopeOf(target) : 0.45;
        if (stat.weight > 0 && stage > 0 && scope > 0) {
          contributions.push({
            source: "skill",
            sourceName: skillName,
            score: stagePercent(stage) * scope * stat.weight,
            value: stagePercent(stage),
            stage,
            stats: stat.labels,
            scope,
            text: `${skillName}: ${stat.labels.join(", ")} +${stage} stage`,
          });
        }
      }
    }

    if (ally.trait) {
      const trait = { ...ally.trait, ...(overlay.trait ?? {}) };
      const traitName = stripTags(trait.name ?? "Trait");
      for (const line of Object.values((trait.lines ?? {}) as Any)) {
        const text = lineText(line);
        if (!/ally|allies|party|tag|attribute/i.test(text)) continue;
        for (const parsed of parseLine(text)) {
          addContribution(
            contributions,
            parsed,
            "trait",
            traitName,
            triggerFactor(String(trait.trigger ?? ""), parsed.text),
          );
        }
      }

      if (trait.attached) {
        const attachedName = stripTags(
          overlay.trait?.attached?.name ??
            trait.attached.name ??
            "Trait tambahan",
        );
        for (const line of Object.values((trait.attached.lines ?? {}) as Any)) {
          const text = lineText(line);
          if (!/ally|allies|party|tag|attribute/i.test(text)) continue;
          for (const parsed of parseLine(text)) {
            addContribution(
              contributions,
              parsed,
              "trait",
              attachedName,
              triggerFactor(String(trait.attached.trigger ?? ""), parsed.text),
            );
          }
        }
      }
    }

    const treeId = stats.units?.[heroId]?.training?.tree;
    const tree = treeId ? trees.trees?.[String(treeId)] : null;
    if (tree) {
      const seen = new Set<string>();
      for (const panel of Object.values(tree as Any)) {
        if (!panel || panel.e == null) continue;
        const effect = String(trees.effects?.[panel.e] ?? "");
        if (!effect) continue;
        for (const part of effect.split(/<br\s*\/?>|\n/i)) {
          const text = stripTags(part);
          if (!text || seen.has(text)) continue;
          seen.add(text);
          if (!/ally|allies|party/i.test(text)) continue;
          if (/when an ally is hit|when an ally is ko|when an ally reaches/i.test(text)) {
            continue;
          }
          for (const parsed of parseLine(text)) {
            addContribution(
              contributions,
              parsed,
              "training",
              stripTags(panel.n ?? "Talenta"),
              0.6,
            );
          }
        }
      }
    }

    const merged = mergeTraining(contributions);
    const total = merged.reduce((sum, item) => sum + item.score, 0);
    if (total <= 0) continue;
    entries.push({
      character,
      heroId,
      score: Math.round(total * 10) / 10,
      contributions: merged.sort((a, b) => b.score - a.score),
    });
  }

  return entries.sort((a, b) => b.score - a.score);
}

export const BUFFER_SOURCES: { key: BuffSource | "all"; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "leader", label: "Leader" },
  { key: "skill", label: "Skill Dukungan" },
  { key: "trait", label: "Trait" },
  { key: "training", label: "Talenta" },
];

export function contributionScore(
  entry: BufferEntry,
  source: BuffSource | "all",
): number {
  if (source === "all") return entry.score;
  return entry.contributions
    .filter((item) => item.source === source)
    .reduce((sum, item) => sum + item.score, 0);
}
