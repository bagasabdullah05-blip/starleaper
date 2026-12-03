"use client";

import { useState } from "react";

export function BuildForm({ characterId }: { characterId: string }) {
  const [form, setForm] = useState({ name: "", content: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, characterId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Gagal menyimpan");
      }
      setForm({ name: "", content: "" });
      setDone(true);
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        required
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Nama kamu"
        className="field"
      />
      <textarea
        required
        rows={5}
        value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })}
        placeholder={"Contoh:\n- Talent Tree: fokus node kiri untuk ATK\n- Pasif: rank S\n- Role formasi: DPS utama + helper\n- Cocok dipasangkan dengan ..."}
        className="field resize-none"
      />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
        {busy ? "Menyimpan..." : done ? "Terkirim!" : "Kirim Build"}
      </button>
    </form>
  );
}
