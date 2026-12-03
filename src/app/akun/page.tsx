"use client";

import { useState } from "react";

export default function AkunPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, ...form }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Gagal");
      }
      window.location.href = "/koleksi";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm space-y-4">
      <header className="text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-gradient-to-b from-[#f5cb7a] to-[#c9963f] text-xl font-black text-black shadow-[0_10px_30px_-12px_rgba(224,177,92,0.8)]">
          ★
        </div>
        <h1 className="mt-3 text-xl font-bold">
          {mode === "login" ? "Masuk ke akunmu" : "Buat akun baru"}
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Akun menyimpan koleksi unit (bintang & level) di server. Tanpa akun, koleksi hanya
          tersimpan di browser ini.
        </p>
      </header>

      <form onSubmit={submit} className="card space-y-3 p-5">
        <label className="block text-xs text-zinc-400">
          Nama
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="2-24 karakter"
            className="field mt-1"
          />
        </label>
        <label className="block text-xs text-zinc-400">
          Kata sandi
          <input
            required
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Minimal 4 karakter"
            className="field mt-1"
          />
        </label>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar & Masuk"}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="w-full text-center text-xs text-zinc-400 transition hover:text-accent"
        >
          {mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
        </button>
      </form>

      <p className="text-center text-[10px] text-zinc-600">
        Sesi berlaku 30 hari. Kata sandi disimpan dalam bentuk hash.
      </p>
    </div>
  );
}
