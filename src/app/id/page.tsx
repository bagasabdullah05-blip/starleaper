"use client";

import { useEffect, useMemo, useState } from "react";

type PlayerEntry = {
  id: number;
  playerId: string;
  name: string;
  level: string;
  note: string;
  createdAt: string;
};

export default function PlayerIdsPage() {
  const [players, setPlayers] = useState<PlayerEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ playerId: "", name: "", level: "", note: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/ids", { cache: "no-store" });
    setPlayers(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!players) return [];
    const q = query.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.playerId.toLowerCase().includes(q) ||
        p.note.toLowerCase().includes(q),
    );
  }, [players, query]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ids", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Gagal menyimpan");
      }
      setForm({ playerId: "", name: "", level: "", note: "" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (playerId: string) => {
    try {
      await navigator.clipboard.writeText(playerId);
      setCopied(playerId);
      setTimeout(() => setCopied(null), 1600);
    } catch {}
  };

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">ID Pemain</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Daftarkan ID kamu, lalu cari teman untuk mengisi slot friend (maks 50) dan dapat
          Friend Points dari helper.
        </p>
      </header>

      <form onSubmit={submit} className="card space-y-3 p-4">
        <div className="section-title">Tambah ID kamu</div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <input
            required
            value={form.playerId}
            onChange={(e) => setForm({ ...form, playerId: e.target.value })}
            placeholder="ID Pemain (Profil → salin)"
            className="field"
          />
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Nama in-game"
            className="field"
          />
          <input
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}
            placeholder="Level / total force (opsional)"
            className="field"
          />
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Catatan: helper yang disetel, dll (opsional)"
            className="field"
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
          {busy ? "Menyimpan..." : "Daftarkan"}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, ID, atau catatan..."
          className="field flex-1"
        />
        <span className="text-xs text-zinc-500">
          {players === null ? "…" : `${filtered.length} pemain`}
        </span>
      </div>

      {players === null ? (
        <p className="text-sm text-zinc-500">Memuat...</p>
      ) : filtered.length === 0 ? (
        <div className="card p-5 text-center text-sm text-zinc-500">
          {query
            ? "Tidak ada yang cocok dengan pencarian."
            : "Belum ada ID terdaftar. Jadilah yang pertama!"}
        </div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((p) => (
            <li key={p.id} className="card flex flex-wrap items-center gap-x-3 gap-y-1.5 p-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-bold text-accent">
                {p.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">{p.name}</span>
                  <span className="rounded-md bg-[#0c1018] px-2 py-0.5 font-mono text-[11px] text-accent">
                    {p.playerId}
                  </span>
                </div>
                {(p.level || p.note) && (
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {p.level && <span>Lv {p.level}</span>}
                    {p.level && p.note && <span> · </span>}
                    {p.note}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => copy(p.playerId)}
                className={`ml-auto rounded-lg border px-2.5 py-1.5 text-xs transition ${
                  copied === p.playerId
                    ? "border-emerald-500/50 text-emerald-300"
                    : "border-border text-zinc-400 hover:border-accent/60 hover:text-accent"
                }`}
              >
                {copied === p.playerId ? "Tersalin ✓" : "Salin ID"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
