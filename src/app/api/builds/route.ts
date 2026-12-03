import { addBuild, getBuilds } from "@/lib/store";
import { getCharacter } from "@/lib/characters";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const characterId = searchParams.get("characterId") ?? undefined;
  return Response.json(await getBuilds(characterId));
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) {
    return Response.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
  const characterId = String(body.characterId ?? "").trim();
  const name = String(body.name ?? "").trim();
  const content = String(body.content ?? "").trim();
  const data = body.data == null ? null : String(body.data);
  if (!getCharacter(characterId)) {
    return Response.json({ error: "Karakter tidak ditemukan" }, { status: 400 });
  }
  if (!name || !content) {
    return Response.json({ error: "Nama dan isi build wajib diisi" }, { status: 400 });
  }
  const entry = await addBuild({
    characterId,
    name: name.slice(0, 32),
    content: content.slice(0, 2000),
    data: data && data.length <= 8000 ? data : null,
  });
  return Response.json(entry, { status: 201 });
}
