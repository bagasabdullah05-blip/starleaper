import charactersRaw from "@/data/characters.json";

export type Rarity = "SSR" | "SR" | "R" | "108 Stars" | "Guest";

export type GameCharacter = {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  role: "Attack" | "Defense" | "Support" | "Recover" | string;
  element: string;
  element2: string | null;
  weapon: string;
  weapon2: string | null;
  image: string;
};

export const characters = charactersRaw as GameCharacter[];

export function getCharacter(id: string): GameCharacter | undefined {
  return characters.find((c) => c.id === id);
}

export function characterImage(c: GameCharacter, width = 140): string {
  return `https://starleap.gensopedia.org/w/Special:FilePath/${encodeURIComponent(c.image)}?width=${width}`;
}

export const ROLE_LABEL: Record<string, string> = {
  Attack: "Serang",
  Defense: "Tahan",
  Support: "Dukung",
  Recover: "Pulih",
};

export function roleColor(role: string): string {
  switch (role) {
    case "Attack":
      return "bg-red-500/15 text-red-300 border-red-500/30";
    case "Defense":
      return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    case "Support":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "Recover":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    default:
      return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
  }
}

export function rarityColor(rarity: string): string {
  switch (rarity) {
    case "SSR":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "SR":
      return "bg-violet-500/15 text-violet-300 border-violet-500/30";
    case "R":
      return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
    case "108 Stars":
      return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
    default:
      return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
  }
}

export function elementColor(element: string | null): string {
  switch (element) {
    case "Fire":
      return "bg-red-500/15 text-red-300 border-red-500/30";
    case "Water":
      return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    case "Lightning":
      return "bg-yellow-500/15 text-yellow-300 border-yellow-500/30";
    case "Earth":
      return "bg-orange-500/15 text-orange-300 border-orange-500/30";
    case "Wind":
      return "bg-teal-500/15 text-teal-300 border-teal-500/30";
    case "Holy":
      return "bg-white/15 text-zinc-100 border-white/30";
    case "Dark":
      return "bg-purple-500/15 text-purple-300 border-purple-500/30";
    default:
      return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
  }
}

export const ELEMENT_LABEL: Record<string, string> = {
  Fire: "Api",
  Water: "Air",
  Lightning: "Listrik",
  Earth: "Tanah",
  Wind: "Angin",
  Holy: "Suci",
  Dark: "Gelap",
};

export const WEAPON_LABEL: Record<string, string> = {
  Sword: "Pedang",
  Melee: "Tangan",
  Wisdom: "Tongkat",
};
