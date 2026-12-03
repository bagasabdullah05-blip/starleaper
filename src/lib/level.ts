export const MAX_LEVEL = 50;
export const MAX_STARS = 6;

const ASC = [
  { cap: 20, step: 0 },
  { cap: 25, step: 1 },
  { cap: 30, step: 2 },
  { cap: 35, step: 3 },
  { cap: 40, step: 4 },
  { cap: 45, step: 5 },
  { cap: 50, step: 6 },
];

export function ascensionStep(level: number): number {
  for (let i = ASC.length - 1; i >= 0; i--) {
    if (level <= ASC[i].cap) return ASC[i].step;
  }
  return 6;
}

export function ascensionLabel(level: number): string {
  const s = ascensionStep(level);
  return s === 0 ? "belum dibuka (cap Lv 20)" : `Ascension ${s}/6 (cap Lv ${ASC[s].cap})`;
}
