import Link from "next/link";
import { BufferList } from "@/components/buffer-list";
import { getBufferEntries } from "@/lib/tiers";

export default function BufferPage() {
  const entries = getBufferEntries();
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Data Buffer</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Daftar mentah unit dengan efek buff ke ally dari leader skill, skill Dukungan, trait,
          dan pasif talenta. Tanpa skor atau tier — semua nilai ditampilkan seperti di datamine.
        </p>
        <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
          <Link href="/damage" className="btn-ghost !px-3 !py-1.5 !text-xs">
            Ranking damage →
          </Link>
          <Link href="/banding" className="btn-ghost !px-3 !py-1.5 !text-xs">
            Pembanding build →
          </Link>
        </div>
      </header>
      <BufferList entries={entries} />
    </div>
  );
}
