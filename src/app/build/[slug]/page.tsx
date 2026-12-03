import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SheetWrapper } from "@/components/sheet-wrapper";
import { BuildForm } from "@/components/build-form";
import {
  ELEMENT_LABEL,
  ROLE_LABEL,
  WEAPON_LABEL,
  characterImage,
  characters,
  elementColor,
  getCharacter,
  rarityColor,
  roleColor,
} from "@/lib/characters";
import { getSheetData, summarizeBuildData } from "@/lib/game";
import { getSkillDamages, getPassiveBuffs } from "@/lib/damage";
import { MAX_STARS } from "@/lib/level";
import { getBuilds } from "@/lib/store";

export const dynamic = "force-dynamic";

async function BuildsSection({ characterId }: { characterId: string }) {
  const builds = await getBuilds(characterId);
  if (builds.length === 0) {
    return (
      <div className="card p-5 text-center text-sm text-zinc-500">
        Belum ada build untuk karakter ini. Jadilah yang pertama!
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {builds.map((b) => {
        const summary = summarizeBuildData(b.data ?? null);
        return (
          <li key={b.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="grid size-6 place-items-center rounded-full bg-accent/15 text-[11px] font-bold text-accent">
                {b.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="font-semibold">{b.name}</span>
              <span className="text-[11px] text-zinc-500">
                {new Date(b.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            {summary && <p className="mt-1.5 text-xs text-accent">{summary}</p>}
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
              {b.content}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default async function CharacterBuildPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const character = getCharacter(slug);
  if (!character) notFound();

  const sheet = getSheetData(character);
  const hasData = Boolean(sheet.heroId);
  const skillVariants = Array.from({ length: MAX_STARS + 1 }, (_, s) =>
    sheet.heroId ? getSkillDamages(sheet.heroId, s) : [],
  );
  const passiveVariants = Array.from({ length: MAX_STARS + 1 }, (_, s) =>
    sheet.heroId ? getPassiveBuffs(sheet.heroId, s) : [],
  );

  const badge = (cls: string, label: string) => (
    <span className={`badge ${cls}`}>{label}</span>
  );

  return (
    <div className="space-y-4">
      <Link href="/build" className="inline-flex items-center gap-1 text-xs text-zinc-500 transition hover:text-accent">
        ← Semua karakter
      </Link>

      <section className="card relative overflow-hidden">
        <div aria-hidden className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={characterImage(character, 600)}
            alt=""
            className="size-full scale-110 object-cover opacity-25 blur-2xl"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0b0e15] via-[#0b0e15]/85 to-[#0b0e15]/40" />
        </div>
        <div className="relative flex items-center gap-4 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={characterImage(character, 240)}
            alt={character.name}
            className="size-20 shrink-0 rounded-xl border border-white/10 object-cover shadow-lg sm:size-24"
          />
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-lg font-bold leading-tight sm:text-xl">
              {character.name}
              <span className="block text-sm font-normal text-zinc-400 sm:inline sm:pl-1.5">
                : {character.title}
              </span>
            </h1>
            <div className="flex flex-wrap gap-1.5">
              {badge(rarityColor(character.rarity), character.rarity)}
              {badge(roleColor(character.role), ROLE_LABEL[character.role] ?? character.role)}
              {badge(elementColor(character.element), ELEMENT_LABEL[character.element] ?? character.element)}
              {character.element2 &&
                badge(elementColor(character.element2), ELEMENT_LABEL[character.element2] ?? character.element2)}
              {badge("border-border bg-white/[0.03] text-zinc-400", WEAPON_LABEL[character.weapon] ?? character.weapon)}
              {character.weapon2 &&
                badge("border-border bg-white/[0.03] text-zinc-400", WEAPON_LABEL[character.weapon2] ?? character.weapon2)}
            </div>
          </div>
        </div>
      </section>

      {hasData ? (
        <SheetWrapper
          character={character}
          characterId={character.id}
          kit={sheet.kit}
          stats={sheet.stats}
          tree={sheet.tree}
          weapon={sheet.weapon}
          armor={sheet.armor}
          skillVariants={skillVariants}
          passiveVariants={passiveVariants}
        />
      ) : (
        <div className="card p-4 text-sm text-zinc-500">
          Data sheet untuk karakter ini belum tersedia di datamine — build berupa teks saja.
          <div className="mt-3">
            <BuildForm characterId={character.id} />
          </div>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="section-title">Build komunitas</h2>
        <Suspense
          fallback={<div className="card p-4 text-sm text-zinc-500">Memuat build...</div>}
        >
          <BuildsSection characterId={character.id} />
        </Suspense>
      </section>
    </div>
  );
}
