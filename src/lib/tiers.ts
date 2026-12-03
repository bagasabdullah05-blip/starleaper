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

export type BuffDetail = {
  source: BuffSource;
  sourceName: string;
  stats: string[];
  value?: number;
  stage?: number;
  stages?: number[];
  target: string;
  trigger?: string;
  uses?: string;
  text: string;
};

export type BufferEntry = {
  character: GameCharacter;
  heroId: string;
  details: BuffDetail[];
};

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

function statLabels(raw: string): string[] {
  const s = raw.toLowerCase();
  if (/basic stats|all stats/.test(s)) return ["semua stat"];
  const labels: string[] = [];
  const entries: [string, string][] = [
    ["patk", "PATK"],
    ["matk", "MATK"],
    ["atk", "ATK"],
    ["pdef", "PDEF"],
    ["mdef", "MDEF"],
    ["def", "DEF"],
    ["hp", "HP"],
    ["spd", "SPD"],
    ["agi", "SPD"],
  ];
  for (const [token, label] of entries) {
    if (new RegExp(`\\b${token}\\b`).test(s) && !labels.includes(label)) {
      labels.push(label);
    }
  }
  return labels;
}

function targetOf(text: string): string {
  const s = text.toLowerCase();
  if (/all allies|^allies$|party/.test(s)) return "semua ally";
  if (/target attribute|matching tag|specified tag|specified attribute/.test(s)) {
    return "tag/atribut tertentu";
  }
  if (/row|front|back|column/.test(s)) return "satu baris";
  if (/one ally|target ally|ally in front|ally in back|ally behind|that ally/.test(s)) {
    return "1 ally";
  }
  if (/self|your/.test(s)) return "diri sendiri";
  return "—";
}

type Parsed = Omit<BuffDetail, "source" | "sourceName">;

function parseLine(raw: string): Parsed[] {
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
  const out: Parsed[] = [];

  for (const segment of segments) {
    const percent = segment.match(
      /increase\s+(.+?)\s+of\s+(.+?)\s+by\s+([\d.]+)\s*%/i,
    );
    if (percent) {
      const labels = statLabels(percent[1]);
      if (labels.length > 0) {
        out.push({
          stats: labels,
          value: Number(percent[3]),
          target: targetOf(percent[2]),
          text: segment,
        });
      }
      continue;
    }

    const targetPercent = segment.match(
      /increase\s+(?:\d+\s+)?target ally\s+(.+?)\s+by\s+([\d.]+)\s*%/i,
    );
    if (targetPercent) {
      const labels = statLabels(targetPercent[1]);
      if (labels.length > 0) {
        out.push({
          stats: labels,
          value: Number(targetPercent[2]),
          target: "1 ally",
          text: segment,
        });
      }
      continue;
    }

    const stagePhrase = segment.match(
      /increase\s+(?:the\s+)?(.+?)\s+of\s+(.+?)\s+by\s+(\d+)\s+(?:stages?|levels?)/i,
    );
    if (stagePhrase) {
      const labels = statLabels(stagePhrase[1]);
      if (labels.length > 0) {
        out.push({
          stats: labels,
          stage: Number(stagePhrase[3]),
          target: targetOf(stagePhrase[2]),
          text: segment,
        });
      }
      continue;
    }

    const stageAfter = segment.match(
      /buff\s*\(\+(\d+)\)\s+([A-Za-z&\s]+?)\s+of\s+(.+)$/i,
    );
    if (stageAfter) {
      const labels = statLabels(stageAfter[2]);
      if (labels.length > 0) {
        out.push({
          stats: labels,
          stage: Number(stageAfter[1]),
          target: targetOf(stageAfter[3]),
          text: segment,
        });
      }
      continue;
    }

    const stageAndAlly = segment.match(
      /buff\s+(?:your\s+)?([A-Za-z&\s]+?)\s*\(\+(\d+)\)\s+and\s+that\s+of\s+(.+)$/i,
    );
    if (stageAndAlly) {
      const labels = statLabels(stageAndAlly[1]);
      if (labels.length > 0) {
        out.push({
          stats: labels,
          stage: Number(stageAndAlly[2]),
          target: targetOf(stageAndAlly[3]),
          text: segment,
        });
      }
      continue;
    }

    const stage = segment.match(
      /buff\s+([A-Za-z&\s]+?)\s*\(\+(\d+)\)\s+of\s+(.+)$/i,
    );
    if (stage) {
      const labels = statLabels(stage[1]);
      if (labels.length > 0) {
        out.push({
          stats: labels,
          stage: Number(stage[2]),
          target: targetOf(stage[3]),
          text: segment,
        });
      }
    }
  }

  return out;
}

function dedupeTraining(details: BuffDetail[]): BuffDetail[] {
  const best = new Map<string, BuffDetail>();
  const out: BuffDetail[] = [];
  for (const item of details) {
    if (item.source !== "training") {
      out.push(item);
      continue;
    }
    const key = `${item.sourceName}|${[...item.stats].sort().join("+")}|${item.target}`;
    const prev = best.get(key);
    const rank = (item.stage ?? 0) * 1000 + (item.value ?? 0);
    const prevRank = prev ? (prev.stage ?? 0) * 1000 + (prev.value ?? 0) : -1;
    if (!prev) {
      best.set(key, item);
      out.push(item);
    } else if (rank > prevRank) {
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
    const details: BuffDetail[] = [];

    if (ally.leader) {
      const leader = { ...ally.leader, ...(overlay.leader ?? {}) };
      for (const line of Object.values((leader.lines ?? {}) as Any)) {
        for (const parsed of parseLine(lineText(line))) {
          details.push({
            ...parsed,
            source: "leader",
            sourceName: "Leader",
            trigger: String(leader.trigger ?? ""),
          });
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
        const labels = statLabels(rawStats.join(" "));
        const values = Object.values((row.v ?? {}) as Any)
          .map((v) => Number(String(v).replace("%", "")))
          .filter((v) => Number.isFinite(v));
        const stage = values.length > 0 ? Math.max(...values) : 0;
        if (labels.length === 0 || stage <= 0) continue;
        details.push({
          source: "skill",
          sourceName: skillName,
          stats: labels,
          stage,
          stages: values.length > 1 ? values : undefined,
          target: String(skill.target || "—"),
          uses: skill.uses ? String(skill.uses) : undefined,
          text: `${labels.join(" & ")} +${stage} stage`,
        });
      }
    }

    if (ally.trait) {
      const trait = { ...ally.trait, ...(overlay.trait ?? {}) };
      const traitName = stripTags(trait.name ?? "Trait");
      for (const line of Object.values((trait.lines ?? {}) as Any)) {
        const text = lineText(line);
        if (!/ally|allies|party|tag|attribute/i.test(text)) continue;
        for (const parsed of parseLine(text)) {
          details.push({
            ...parsed,
            source: "trait",
            sourceName: traitName,
            trigger: String(trait.trigger ?? ""),
          });
        }
      }

      if (trait.attached) {
        const attachedName = stripTags(
          overlay.trait?.attached?.name ?? trait.attached.name ?? "Trait tambahan",
        );
        for (const line of Object.values((trait.attached.lines ?? {}) as Any)) {
          const text = lineText(line);
          if (!/ally|allies|party|tag|attribute/i.test(text)) continue;
          for (const parsed of parseLine(text)) {
            details.push({
              ...parsed,
              source: "trait",
              sourceName: attachedName,
              trigger: String(trait.attached.trigger ?? ""),
            });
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
            details.push({
              ...parsed,
              source: "training",
              sourceName: stripTags(panel.n ?? "Talenta"),
              trigger: effect.match(/\[([^\]]+)\]/)?.[1] ?? "",
            });
          }
        }
      }
    }

    const merged = dedupeTraining(details);
    if (merged.length === 0) continue;
    entries.push({ character, heroId, details: merged });
  }

  return entries.sort((a, b) => a.character.name.localeCompare(b.character.name));
}

export const BUFFER_SOURCES: { key: BuffSource | "all"; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "leader", label: "Leader" },
  { key: "skill", label: "Skill Dukungan" },
  { key: "trait", label: "Trait" },
  { key: "training", label: "Talenta" },
];
