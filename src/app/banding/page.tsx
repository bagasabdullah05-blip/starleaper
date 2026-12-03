import { CompareBuilds } from "@/components/compare-builds";

export default function BandingPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Pembanding Build</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Bandingkan build yang kamu susun sendiri: level, bintang, talenta, gear, pasif, dan
          potensi damage side by side.
        </p>
      </header>
      <CompareBuilds />
    </div>
  );
}
