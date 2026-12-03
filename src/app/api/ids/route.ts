import { addPlayer, findPlayer, getPlayers } from "@/lib/store";

export async function GET() {
  return Response.json(await getPlayers());
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
  const playerId = String(body.playerId ?? "").trim();
  const name = String(body.name ?? "").trim();
  const level = String(body.level ?? "").trim();
  const note = String(body.note ?? "").trim();
  if (!playerId || !name) {
    return Response.json({ error: "ID pemain dan nama wajib diisi" }, { status: 400 });
  }
  if (playerId.length > 32) {
    return Response.json({ error: "ID pemain terlalu panjang" }, { status: 400 });
  }
  if (await findPlayer(playerId)) {
    return Response.json({ error: "ID pemain sudah terdaftar" }, { status: 409 });
  }
  const entry = await addPlayer({
    playerId,
    name: name.slice(0, 32),
    level: level.slice(0, 16),
    note: note.slice(0, 200),
  });
  return Response.json(entry, { status: 201 });
}
