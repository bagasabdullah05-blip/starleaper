"use client";

import { useEffect, useState } from "react";
import { CharacterSheet } from "@/components/character-sheet";
import type {
  ArmorData,
  KitData,
  SheetStats,
  TreeData,
  WeaponData,
} from "@/lib/game";
import type { PassiveBuff, SkillDamage } from "@/lib/damage";
import type { GameCharacter } from "@/lib/characters";

export function SheetWrapper({
  character,
  characterId,
  kit,
  stats,
  tree,
  weapon,
  armor,
  skillVariants,
  passiveVariants,
}: {
  character: GameCharacter;
  characterId: string;
  kit: KitData | null;
  stats: SheetStats | null;
  tree: TreeData | null;
  weapon: WeaponData | null;
  armor: ArmorData | null;
  skillVariants: SkillDamage[][];
  passiveVariants: PassiveBuff[][];
}) {
  const [busy, setBusy] = useState(false);
  const [userName, setUserName] = useState("Tamu");

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((u) => {
        if (u && u.name) setUserName(u.name);
      })
      .catch(() => {});
  }, []);

  const save = async (sel: {
    tree: number[];
    weapon: number;
    armor: Record<string, number>;
    level: number;
    stars: number;
    note: string;
  }) => {
    setBusy(true);
    try {
      const res = await fetch("/api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId,
          name: userName,
          content: sel.note || `Lv ${sel.level}, bintang ${sel.stars}`,
          data: JSON.stringify(sel),
        }),
      });
      if (!res.ok) return false;
      window.location.reload();
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <CharacterSheet
      character={character}
      kit={kit}
      stats={stats}
      tree={tree}
      weapon={weapon}
      armor={armor}
      skillVariants={skillVariants}
      passiveVariants={passiveVariants}
      onSave={save}
      busy={busy}
    />
  );
}
