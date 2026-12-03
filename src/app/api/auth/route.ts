import { createSession, destroySession, getSessionUser, loginUser, registerUser } from "@/lib/auth";

export async function GET() {
  return Response.json(await getSessionUser());
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "");
  const name = String(body?.name ?? "");
  const password = String(body?.password ?? "");

  if (action === "register") {
    const result = await registerUser(name, password);
    if ("error" in result) return Response.json(result, { status: 400 });
    await createSession(result.id);
    return Response.json(result, { status: 201 });
  }
  if (action === "login") {
    const result = await loginUser(name, password);
    if ("error" in result) return Response.json(result, { status: 401 });
    await createSession(result.id);
    return Response.json(result);
  }
  if (action === "logout") {
    await destroySession();
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Aksi tidak dikenal" }, { status: 400 });
}
