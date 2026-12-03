import { DamageRanking } from "@/components/damage-ranking";
import { getAllDamageRows } from "@/lib/damage";

export default function DamagePage() {
  const rows = getAllDamageRows();
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Ranking Damage Maksimal</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Potensi damage tertinggi tiap karakter di level maks ★6, dihitung dari stat datamine,
          pohon talenta penuh, dan senjata grade S.
        </p>
      </header>
      <DamageRanking rows={rows} />
    </div>
  );
}
