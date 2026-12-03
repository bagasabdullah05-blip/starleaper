"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ELEMENT_LABEL,
  ROLE_LABEL,
  characterImage,
  elementColor,
  rarityColor,
  roleColor,
} from "@/lib/characters";
import {
  BUFFER_SOURCES,
  contributionScore,
  type BuffContribution,
  type BuffSource,
  type BufferEntry,
} from "@/lib/tiers";

type TierKey = "S" | "A" | "B" | "C" | "D";

const TIERS: {
  key: TierKey;
  label: string;
  desc: string;
  badge: string;
  bar: string;
}[] = [
  {
    key: "S",
    label: "Inti tim",
    desc: "Buff besar dan luas, paling layak dibawa",
    badge: "border-amber-400/50 bg-amber-400/10 text-amber-300",
    bar: "from-amber-500 to-yellow-300",
  },
  {
    key: "A",
    label: "Sangat kuat",
    desc: "Buff besar dengan syarat formasi/tag",
    badge: "border-violet-400/50 bg-violet-400/10 text-violet-300",
    bar: "from-violet-500 to-fuchsia-300",
  },
  {
    key: "B",
    label: "Berguna",
    desc: "Buff jelas, tapi cakupan atau nilainya terbatas",
    badge: "border-sky-400/50 bg-sky-400/10 text-sky-300",
    bar: "from-sky-500 to-cyan-300",
  },
  {
    key: "C",
    label: "Situasional",
    desc: "Butuh formasi khusus atau buffnya kecil",
    badge: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300",
    bar: "from-emerald-500 to-teal-300",
  },
  {
    key: "D",
    label: "Minim",
    desc: "Kontribusi buff paling kecil",
    badge: "border-zinc-500/50 bg-zinc-500/10 text-zinc-400",
    bar: "from-zinc-600 to-zinc-400",
  },
];

const SOURCE_LABEL: Record<BuffSource, string> = {
  leader: "Leader",
  skill: "Skill",
  trait: "Trait",
  training: "Talenta",
};

const SOURCE_CLASS: Record<BuffSource, string> = {
  leader: "border-accent/40 bg-accent/10 text-accent",
  skill: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  trait: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  training: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
};

function tierFor(index: number, total: number): TierKey {
  const p = total <= 1 ? 0 : index / total;
  if (p < 0.08) return "S";
  if (p < 0.28) return "A";
  if (p < 0.52) return "B";
  if (p < 0.76) return "C";
  return "D";
}

function scopeLabel(scope: number): string {
  if (scope >= 1) return "semua ally";
  if (scope >= 0.75) return "tag/atribut";
  if (scope >= 0.7) return "1 baris";
  if (scope >= 0.55) return "baris + tag";
  if (scope >= 0.45) return "1 ally";
  return "terbatas";
}

function contributionLabel(item: BuffContribution): string {
  const stats = item.stats.join(" & ");
  const amount = item.stage
    ? `+${item.value}% (stage ${item.stage})`
    : `+${item.value}%`;
  const prefix = item.source === "leader" ? "" : `${item.sourceName} · `;
  return `${prefix}${stats} ${amount} · ${scopeLabel(item.scope)}`;
}

function BufferCard({
  entry,
  score,
  max,
  rank,
  source,
}: {
  entry: BufferEntry;
  score: number;
  max: number;
  rank: number;
  source: BuffSource | "all";
}) {
  const c = entry.character;
  const top = entry.contributions
    .filter((item) => source === "all" || item.source === source)
    .slice(0, 2);
  return (
    <li className="card flex gap-2.5 p-2.5">
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-[#0c1018]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={characterImage(c, 120)}
          alt={c.name}
          loading="lazy"
          className="size-full object-cover"
        />
        <span className="absolute bottom-0 left-0 rounded-tr-md bg-black/75 px-1 text-[8px] font-bold tabular-nums text-zinc-300">
          #{rank}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/build/${c.id}`}
              className="block truncate text-sm font-semibold hover:text-accent"
            >
              {c.name}
            </Link>
            <div className="truncate text-[10px] text-zinc-500">{c.title}</div>
          </div>
          <div className="shrink-0 text-right">
            <div className="text-sm font-bold tabular-nums text-accent">
              {Math.round(score)}
            </div>
            <div className="text-[8px] uppercase tracking-wide text-zinc-600">skor</div>
          </div>
        </div>

        <div className="mt-1 flex flex-wrap gap-1">
          <span className={`badge ${rarityColor(c.rarity)}`}>{c.rarity}</span>
          <span className={`badge ${roleColor(c.role)}`}>
            {ROLE_LABEL[c.role] ?? c.role}
          </span>
          <span className={`badge ${elementColor(c.element)}`}>
            {ELEMENT_LABEL[c.element] ?? c.element}
          </span>
        </div>

        <div className="mt-1.5 space-y-0.5">
          {top.map((item, i) => (
            <div key={i} className="flex items-start gap-1 text-[10px]">
              <span className={`badge shrink-0 ${SOURCE_CLASS[item.source]}`}>
                {SOURCE_LABEL[item.source]}
              </span>
              <span className="min-w-0 flex-1 truncate text-zinc-400" title={item.text}>
                {contributionLabel(item)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#1b2130]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#a97b2c] to-[#f5cb7a]"
            style={{ width: `${Math.max(3, (score / max) * 100)}%` }}
          />
        </div>
      </div>
    </li>
  );
}

export function BufferTierList({ entries }: { entries: BufferEntry[] }) {
  const [source, setSource] = useState<BuffSource | "all">("all");
  const [query, setQuery] = useState("");

  const scored = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .map((entry) => ({ entry, score: contributionScore(entry, source) }))
      .filter((item) => item.score > 0)
      .filter((item) => {
        if (!q) return true;
        return (
          item.entry.character.name.toLowerCase().includes(q) ||
          item.entry.character.title.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.score - a.score);
  }, [entries, source, query]);

  const total = scored.length;
  const max = Math.max(1, ...scored.map((item) => item.score));
  const groups = TIERS.map((tier) => ({
    ...tier,
    items: scored.filter((_, index) => tierFor(index, total) === tier.key),
  }));

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-card/70 p-1">
            {BUFFER_SOURCES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setSource(item.key)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition sm:text-xs ${
                  source === item.key
                    ? "bg-accent text-black"
                    : "text-zinc-400 hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari karakter..."
            className="field min-w-40 flex-1"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-500">
          <span>
            <span className="font-semibold text-zinc-300">{total}</span> unit
          </span>
          <span>Skor tertinggi {Math.round(max)}</span>
          <span>Sumber: {source === "all" ? "semua buff" : SOURCE_LABEL[source]}</span>
        </div>
      </div>

      {total === 0 && (
        <div className="card p-8 text-center text-sm text-zinc-500">
          Tidak ada unit yang cocok dengan filter ini.
        </div>
      )}

      {groups.map(
        (tier) =>
          tier.items.length > 0 && (
            <section key={tier.key} className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl border text-xl font-black ${tier.badge}`}
                >
                  {tier.key}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{tier.label}</div>
                  <div className="text-[10px] text-zinc-500">
                    {tier.desc} · {tier.items.length} unit
                  </div>
                </div>
                <div className="ml-auto h-1 w-16 overflow-hidden rounded-full bg-[#1b2130]">
                  <div className={`h-full w-full bg-gradient-to-r ${tier.bar}`} />
                </div>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {tier.items.map((item) => (
                  <BufferCard
                    key={item.entry.heroId}
                    entry={item.entry}
                    score={item.score}
                    max={max}
                    rank={scored.indexOf(item) + 1}
                    source={source}
                  />
                ))}
              </ul>
            </section>
          ),
      )}

      <div className="card space-y-2 p-4 text-[10px] leading-relaxed text-zinc-500">
        <p className="font-semibold text-zinc-300">Cara membaca skor</p>
        <p>
          Skor = nilai buff × cakupan ally × bobot stat. ATK/PATK/MATK berbobot penuh,
          sedangkan DEF, HP, dan SPD lebih rendah. Buff stage 1–5 dikonversi memakai
          perkiraan +7% / +15% / +22% / +28% / +35%. Trait yang situasional dan pasif
          talenta diberi faktor pengurang. Buff untuk diri sendiri tidak dihitung.
        </p>
        <p>
          Tier dibagi relatif terhadap filter yang aktif, jadi S pada “Skill Dukungan”
          bukan berarti lebih kuat dari S pada “Semua”. Leader hanya aktif saat unit
          dijadikan leader. Ini peringkat potensi buff, bukan meta resmi.
        </p>
      </div>
    </div>
  );
}
