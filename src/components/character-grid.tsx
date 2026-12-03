"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ELEMENT_LABEL,
  ROLE_LABEL,
  WEAPON_LABEL,
  characterImage,
  elementColor,
  rarityColor,
  roleColor,
  type GameCharacter,
} from "@/lib/characters";

const RARITIES = ["SSR", "SR", "108 Stars", "R"] as const;
const ROLES = ["Attack", "Defense", "Support", "Recover"] as const;

export function CharacterGrid({ characters }: { characters: GameCharacter[] }) {
  const [query, setQuery] = useState("");
  const [rarity, setRarity] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return characters.filter((c) => {
      if (rarity && c.rarity !== rarity) return false;
      if (role && c.role !== role) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.element.toLowerCase().includes(q) ||
        c.weapon.toLowerCase().includes(q)
      );
    });
  }, [characters, query, rarity, role]);

  return (
    <div className="space-y-4">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari nama karakter, elemen, atau senjata..."
        className="field"
      />
      <div className="flex flex-wrap gap-1.5">
        {RARITIES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRarity(rarity === r ? null : r)}
            className={`chip ${rarity === r ? "chip-on" : "chip-off"}`}
          >
            {r}
          </button>
        ))}
        <span className="mx-1 w-px self-stretch bg-border" />
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(role === r ? null : r)}
            className={`chip ${role === r ? "chip-on" : "chip-off"}`}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      <p className="text-xs text-zinc-500">
        {filtered.length} karakter
        {(rarity || role || query) && (
          <button
            type="button"
            onClick={() => {
              setRarity(null);
              setRole(null);
              setQuery("");
            }}
            className="ml-2 text-accent hover:underline"
          >
            reset filter
          </button>
        )}
      </p>

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
        {filtered.map((c) => (
          <Link
            key={c.id}
            href={`/build/${c.id}`}
            className="card card-hover group overflow-hidden"
          >
            <div className="relative aspect-square overflow-hidden bg-[#0c1018]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={characterImage(c)}
                alt={c.name}
                loading="lazy"
                className="size-full object-cover transition duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0b0e15] to-transparent" />
            </div>
            <div className="space-y-1.5 p-2">
              <div className="truncate text-xs font-semibold group-hover:text-accent">
                {c.name}
              </div>
              <div className="flex flex-wrap gap-1">
                <span className={`badge ${rarityColor(c.rarity)}`}>{c.rarity}</span>
                <span className={`badge ${roleColor(c.role)}`}>
                  {ROLE_LABEL[c.role] ?? c.role}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-zinc-500">
                <span className={`badge border-0 px-0 ${elementColor(c.element).split(" ")[1]}`}>
                  {ELEMENT_LABEL[c.element] ?? c.element}
                </span>
                <span>{WEAPON_LABEL[c.weapon] ?? c.weapon}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
