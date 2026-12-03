import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type User = { id: string; name: string; hash: string; createdAt: string };

export type SessionUser = { id: string; name: string };

const COOKIE = "slh_session";
const SESSION_DAYS = 30;

type FileUser = { id: string; name: string; hash: string; createdAt: string; sessions?: string[] };

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_PATH = path.join(DATA_DIR, "users.json");
const SECRET_PATH = path.join(DATA_DIR, "session.key");

function readUsers(): Record<string, FileUser> {
  try {
    return JSON.parse(fs.readFileSync(USERS_PATH, "utf8"));
  } catch {
    return {};
  }
}

function writeUsers(users: Record<string, FileUser>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(USERS_PATH, JSON.stringify(users, null, 2));
}

function readSecret(): string {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    return fs.readFileSync(SECRET_PATH, "utf8").trim();
  } catch {
    const secret = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(SECRET_PATH, secret);
    return secret;
  }
}

function sign(payload: string): string {
  const mac = crypto.createHmac("sha256", readSecret()).update(payload).digest("hex");
  return `${payload}.${mac}`;
}

function verifySigned(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx < 0) return null;
  const payload = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expect = crypto.createHmac("sha256", readSecret()).update(payload).digest("hex");
  try {
    if (!crypto.timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(expect, "hex"))) return null;
  } catch {
    return null;
  }
  const [userId, ts] = payload.split("|");
  if (!userId || !ts) return null;
  if (Date.now() - Number(ts) > SESSION_DAYS * 86400_000) return null;
  return userId;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 32).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(test, "hex"));
}

export async function createSession(userId: string) {
  const store = await cookies();
  if (supabaseConfigured && supabase) {
    const token = crypto.randomBytes(24).toString("hex");
    const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString();
    const { error } = await supabase
      .from("sessions")
      .insert({ token, user_id: userId, expires_at: expires });
    if (!error) {
      store.set(COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: SESSION_DAYS * 86400,
        path: "/",
      });
      return;
    }
  }
  store.set(COOKIE, sign(`${userId}|${Date.now()}`), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_DAYS * 86400,
    path: "/",
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token && supabaseConfigured && supabase) {
    await supabase.from("sessions").delete().eq("token", token);
  }
  store.delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;

  if (supabaseConfigured && supabase) {
    const { data } = await supabase
      .from("sessions")
      .select("expires_at, users(id, name)")
      .eq("token", token)
      .maybeSingle();
    if (data && new Date(String(data.expires_at)) > new Date()) {
      const u = data.users as unknown as { id: string; name: string } | null;
      if (u?.id && u?.name) return { id: String(u.id), name: String(u.name) };
    }
    return null;
  }

  const userId = verifySigned(token);
  if (!userId) return null;
  const user = readUsers()[userId];
  return user ? { id: user.id, name: user.name } : null;
}

export async function registerUser(name: string, password: string): Promise<SessionUser | { error: string }> {
  const clean = name.trim();
  if (clean.length < 2 || clean.length > 24) return { error: "Nama 2-24 karakter" };
  if (password.length < 4) return { error: "Kata sandi minimal 4 karakter" };
  const hash = hashPassword(password);

  if (supabaseConfigured && supabase) {
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .ilike("name", clean)
      .maybeSingle();
    if (existing) return { error: "Nama sudah dipakai" };
    const { data, error } = await supabase
      .from("users")
      .insert({ name: clean, hash })
      .select("id, name")
      .single();
    if (error || !data) return { error: "Gagal membuat akun" };
    return { id: String(data.id), name: String(data.name) };
  }

  const users = readUsers();
  if (Object.values(users).some((u) => u.name.toLowerCase() === clean.toLowerCase())) {
    return { error: "Nama sudah dipakai" };
  }
  const id = crypto.randomUUID();
  users[id] = { id, name: clean, hash, createdAt: new Date().toISOString() };
  writeUsers(users);
  return { id, name: clean };
}

export async function loginUser(name: string, password: string): Promise<SessionUser | { error: string }> {
  const clean = name.trim();

  if (supabaseConfigured && supabase) {
    const { data } = await supabase
      .from("users")
      .select("id, name, hash")
      .ilike("name", clean)
      .maybeSingle();
    if (!data || !verifyPassword(password, String(data.hash))) {
      return { error: "Nama atau kata sandi salah" };
    }
    return { id: String(data.id), name: String(data.name) };
  }

  const user = Object.values(readUsers()).find((u) => u.name.toLowerCase() === clean.toLowerCase());
  if (!user || !verifyPassword(password, user.hash)) {
    return { error: "Nama atau kata sandi salah" };
  }
  return { id: user.id, name: user.name };
}
