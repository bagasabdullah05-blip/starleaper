import Link from "next/link";
import { characters, characterImage } from "@/lib/characters";

const STATS = [
  { value: "172", label: "Karakter" },
  { value: "25", label: "Panel Talenta" },
  { value: "8", label: "Grade Gear" },
  { value: "50", label: "Level Maks" },
];

const FEATURES = [
  {
    href: "/id",
    icon: "🪪",
    title: "ID Pemain",
    desc: "Daftarkan ID, cari teman untuk isi 50 slot friend & dapat Friend Points tiap minggu.",
  },
  {
    href: "/build",
    icon: "⚔️",
    title: "Build Karakter",
    desc: "Stat, kit, talenta, senjata & zirah — atur level, bintang, lalu simpan build.",
  },
  {
    href: "/damage",
    icon: "💥",
    title: "Ranking Damage",
    desc: "Bandingkan potensi damage maksimal semua karakter, fisik vs sihir.",
  },
  {
    href: "/buffer",
    icon: "🧪",
    title: "Data Buffer",
    desc: "Lihat efek buff ke ally dari leader skill, skill Dukungan, trait, dan talenta — tanpa skor.",
  },
  {
    href: "/banding",
    icon: "⚖️",
    title: "Pembanding Build",
    desc: "Susun beberapa build sendiri lalu bandingkan level, bintang, gear, dan damage.",
  },
  {
    href: "/koleksi",
    icon: "⭐",
    title: "Koleksi Unit",
    desc: "Tandai unit beserta bintang & level. Tersimpan di server kalau punya akun.",
  },
];

const FEATURED = ["aegir-night-lightning-s-shadow", "georg-calm-swordmaster", "hugo-blazing-wind-of-karaya", "shapur-undefeated-azure-dragon", "viki-time-skipping-girl", "nanami-innocent-big-sister"];

export default function Home() {
  const featured = FEATURED.map((id) => characters.find((c) => c.id === id)).filter(Boolean);
  return (
    <div className="space-y-5">
      <section className="card relative overflow-hidden px-6 py-8 sm:px-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-accent/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full bg-blue-500/10 blur-3xl"
        />
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
          Suikoden STAR LEAP · Komunitas Indonesia
        </p>
        <h1 className="mt-2 max-w-xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">
          Share ID pemain, susun build, <span className="text-accent">kuasai formasi.</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
          Satu tempat untuk komunitas Star Leap: cari teman lewat ID, pelajari kit & talenta
          tiap karakter, dan simpan build terbaikmu — lengkap dengan bintang dan level.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/build" className="btn-primary">
            Mulai susun build
          </Link>
          <Link href="/damage" className="btn-ghost">
            Lihat ranking damage
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-4 gap-2">
          {STATS.map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-border/70 bg-white/[0.02] px-2 py-2.5 text-center"
            >
              <div className="text-lg font-bold tabular-nums text-accent">{s.value}</div>
              <div className="text-[10px] text-zinc-500">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card overflow-hidden p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-zinc-500">
          <span className="section-title !text-xs">Karakter populer</span>
          <Link href="/build" className="hover:text-accent">
            lihat semua →
          </Link>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {featured.map(
            (c) =>
              c && (
                <Link
                  key={c.id}
                  href={`/build/${c.id}`}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-border/60"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={characterImage(c)}
                    alt={c.name}
                    loading="lazy"
                    className="size-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1.5 pb-1 pt-4">
                    <div className="truncate text-[10px] font-semibold text-white">{c.name}</div>
                  </div>
                </Link>
              ),
          )}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <Link key={f.href} href={f.href} className="card card-hover group flex gap-3 p-4">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-white/[0.02] text-lg">
              {f.icon}
            </div>
            <div>
              <div className="text-sm font-semibold group-hover:text-accent">{f.title}</div>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{f.desc}</p>
            </div>
          </Link>
        ))}
      </section>

      <section className="card p-5">
        <h2 className="section-title">Cara pakai</h2>
        <ol className="mt-3 space-y-2 text-sm text-zinc-400">
          {[
            ["Buka ID Pemain", "isi ID dari Profil → salin, lalu daftarkan."],
            ["Cari teman", "cari nama/ID, salin ID-nya, add lewat menu Friends."],
            ["Susun build", "pilih karakter, atur level & bintang, tandai talenta dan gear."],
            ["Cek damage", "bandingkan potensi skill dan simulasikan buff di tab Damage."],
          ].map(([title, desc], i) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full border border-accent/40 bg-accent/10 text-[11px] font-bold text-accent">
                {i + 1}
              </span>
              <span>
                <span className="font-medium text-foreground">{title}</span>
                <span className="text-zinc-500"> — {desc}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

