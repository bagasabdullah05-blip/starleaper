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
  type BuffDetail,
  type BuffSource,
  type BufferEntry,
} from "@/lib/tiers";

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

function amountOf(detail: BuffDetail): string {
  if (detail.stage != null) return `+${detail.stage} stage`;
  if (detail.value != null) return `+${detail.value}%`;
  return "";
}

function DetailRow({ detail }: { detail: BuffDetail }) {
  return (
    <li className="rounded-lg border border-border/60 bg-white/[0.015] p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`badge shrink-0 ${SOURCE_CLASS[detail.source]}`}>
          {SOURCE_LABEL[detail.source]}
        </span>
        <span className="text-xs font-medium">{detail.sourceName}</span>
        {detail.uses && (
          <span className="badge border-border text-[9px] text-zinc-500">{detail.uses}</span>
        )}
      </div>
      <div className="mt-1 text-[11px] text-zinc-300">
        {detail.stats.join(" & ")}{" "}
        <span className="font-semibold text-accent">{amountOf(detail)}</span>
        {detail.target !== "—" && (
          <span className="text-zinc-500"> · {detail.target}</span>
        )}
      </div>
      {detail.stages && detail.stages.length > 1 && (
        <div className="text-[10px] text-zinc-500">
          tier: {detail.stages.join(" → ")} stage
        </div>
      )}
      {detail.trigger && (
        <div className="text-[10px] text-zinc-500">Trigger: {detail.trigger}</div>
      )}
      <div className="mt-0.5 text-[10px] leading-relaxed text-zinc-600" title={detail.text}>
        {detail.text}
      </div>
    </li>
  );
}

function BufferCard({
  entry,
  details,
}: {
  entry: BufferEntry;
  details: BuffDetail[];
}) {
  const c = entry.character;
  return (
    <li className="card flex gap-2.5 p-2.5">
      <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-[#0c1018]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={characterImage(c, 120)}
          alt={c.name}
          loading="lazy"
          className="size-full object-cover"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="min-w-0">
          <Link
            href={`/build/${c.id}`}
            className="block truncate text-sm font-semibold hover:text-accent"
          >
            {c.name}
          </Link>
          <div className="truncate text-[10px] text-zinc-500">{c.title}</div>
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

        <ul className="mt-1.5 space-y-1">
          {details.map((detail, i) => (
            <DetailRow key={i} detail={detail} />
          ))}
        </ul>
      </div>
    </li>
  );
}

export function BufferList({ entries }: { entries: BufferEntry[] }) {
  const [source, setSource] = useState<BuffSource | "all">("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .map((entry) => ({
        entry,
        details: entry.details.filter(
          (detail) => source === "all" || detail.source === source,
        ),
      }))
      .filter((item) => item.details.length > 0)
      .filter((item) => {
        if (!q) return true;
        return (
          item.entry.character.name.toLowerCase().includes(q) ||
          item.entry.character.title.toLowerCase().includes(q)
        );
      });
  }, [entries, source, query]);

  const totalDetails = filtered.reduce((sum, item) => sum + item.details.length, 0);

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
            <span className="font-semibold text-zinc-300">{filtered.length}</span> unit
          </span>
          <span>{totalDetails} baris efek</span>
          <span>Sumber: {source === "all" ? "semua" : SOURCE_LABEL[source]}</span>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="card p-8 text-center text-sm text-zinc-500">
          Tidak ada unit yang cocok dengan filter ini.
        </div>
      )}

      <ul className="grid gap-2 sm:grid-cols-2">
        {filtered.map((item) => (
          <BufferCard
            key={item.entry.heroId}
            entry={item.entry}
            details={item.details}
          />
        ))}
      </ul>

      <div className="card space-y-2 p-4 text-[10px] leading-relaxed text-zinc-500">
        <p className="font-semibold text-zinc-300">Tentang data ini</p>
        <p>
          Semua baris diambil dari datamine: teks leader, skill Dukungan, trait, dan efek
          talenta. Tidak ada skor, bobot stat, atau tier S–D di halaman ini.
        </p>
        <p>
          Stage 1–5 ditampilkan apa adanya. Persentase per stage untuk PATK/MATK belum
          dipublikasikan; yang sudah pasti hanya kurva SPD (stage +1 sampai +5 = 1,07 / 1,15 /
          1,22 / 1,28 / 1,35). Karena itu halaman ini tidak mengubah stage menjadi persen.
        </p>
        <p>
          Leader hanya aktif saat unit dijadikan leader. Trait dan talenta menampilkan nilai
          tertinggi yang tertulis di data, bukan bonus situasional yang sedang aktif.
        </p>
      </div>
    </div>
  );
}
