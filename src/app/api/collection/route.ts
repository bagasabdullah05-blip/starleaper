import { getSessionUser } from "@/lib/auth";
import { readCollection, writeCollection } from "@/lib/collection";
import { characters } from "@/lib/characters";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: "Harus masuk" }, { status: 401 });
  }
  return Response.json(await readCollection(user.id));
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: "Harus masuk" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
  const valid = characters.map((c) => c.id);
  const collection: Record<string, { stars: number; level: number }> = {};
  for (const [characterId, entry] of Object.entries(body)) {
    if (!valid.includes(characterId)) continue;
    const stars = Number((entry as { stars?: unknown }).stars ?? 0);
    const level = Number((entry as { level?: unknown }).level ?? 0);
    if (stars > 0) {
      collection[characterId] = {
        stars: Math.min(5, Math.max(1, stars)),
        level: Math.min(50, Math.max(1, level || 1)),
      };
    }
  }
  await writeCollection(user.id, collection);
  return Response.json(collection);
}
