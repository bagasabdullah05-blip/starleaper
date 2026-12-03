export type CompareSkill = {
  name: string;
  kind: string;
  power: number;
  damage: number;
  min?: number;
  max?: number;
  exact?: boolean;
};

export type ComparePassive = {
  name: string;
  source: string;
  patk: number;
  matk: number;
  dmg: number;
  conditional: boolean;
  tier?: number;
  tierCount?: number;
  note?: string;
};

export type CompareSnapshot = {
  id: string;
  characterId: string;
  name: string;
  title: string;
  image: string;
  rarity: string;
  role: string;
  element: string;
  level: number;
  stars: number;
  panels: number;
  weaponStage: number;
  armorTotal: number;
  passiveCount: number;
  atk: number;
  matk: number;
  skills: CompareSkill[];
  buffAtk?: number;
  buffDmg?: number;
  weak?: boolean;
  buffs?: ComparePassive[];
  totalPatk?: number;
  totalMatk?: number;
  totalDmg?: number;
  baseDamage?: number;
  signature: string;
  createdAt: number;
};

export const COMPARE_KEY = "slh_compare";
export const COMPARE_LIMIT = 8;

export function readCompare(): CompareSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPARE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CompareSnapshot[]) : [];
  } catch {
    return [];
  }
}

function writeCompare(list: CompareSnapshot[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COMPARE_KEY, JSON.stringify(list));
  } catch {
    // localStorage penuh / mode privat — abaikan.
  }
}

export function addCompare(
  snapshot: Omit<CompareSnapshot, "id" | "createdAt">,
): CompareSnapshot[] {
  const list = readCompare().filter(
    (b) => !(b.characterId === snapshot.characterId && b.signature === snapshot.signature),
  );
  list.push({
    ...snapshot,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  });
  const trimmed = list.slice(-COMPARE_LIMIT);
  writeCompare(trimmed);
  return trimmed;
}

export function removeCompare(id: string): CompareSnapshot[] {
  const next = readCompare().filter((b) => b.id !== id);
  writeCompare(next);
  return next;
}

export function clearCompare(): CompareSnapshot[] {
  writeCompare([]);
  return [];
}
