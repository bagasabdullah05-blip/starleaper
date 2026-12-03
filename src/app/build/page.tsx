import { CharacterGrid } from "@/components/character-grid";
import { characters } from "@/lib/characters";

export default function BuildsPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Build Karakter</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Pilih karakter untuk melihat stat, kit, talenta, dan perlengkapan — lalu simpan build
          versimu.
        </p>
      </header>
      <CharacterGrid characters={characters} />
    </div>
  );
}
