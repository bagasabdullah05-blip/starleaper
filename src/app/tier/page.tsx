import Link from "next/link";
import { BufferTierList } from "@/components/buffer-tier-list";
import { getBufferEntries } from "@/lib/tiers";

export default function TierPage() {
  const entries = getBufferEntries();
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Tier List Buffer</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Peringkat unit berdasarkan kekuatan buff ke ally: leader skill, skill Dukungan,
          trait, dan pasif talenta. Cari tahu siapa yang layak jadi buffer inti tim.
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
      <BufferTierList entries={entries} />
    </div>
  );
}
