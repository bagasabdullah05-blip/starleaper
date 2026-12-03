import fs from "node:fs";
import path from "node:path";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export type PlayerEntry = {
  id: number;
  playerId: string;
  name: string;
  level: string;
  note: string;
  createdAt: string;
};

export type Build = {
  id: number;
  characterId: string;
  name: string;
  content: string;
  data?: string | null;
  createdAt: string;
};

const DB_PATH = path.join(process.cwd(), "data", "db.json");

type FileDb = {
  players: PlayerEntry[];
  builds: (Build & { data?: string | null })[];
  seq: number;
};

function readDb(): FileDb {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as FileDb;
  } catch {
    return { players: [], builds: [], seq: 1 };
  }
}

function writeDb(db: FileDb) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function rowToPlayer(r: Record<string, unknown>): PlayerEntry {
  return {
    id: Number(r.id),
    playerId: String(r.player_id),
    name: String(r.name),
    level: String(r.level ?? ""),
    note: String(r.note ?? ""),
    createdAt: String(r.created_at),
  };
}

function rowToBuild(r: Record<string, unknown>): Build {
  return {
    id: Number(r.id),
    characterId: String(r.character_id),
    name: String(r.name),
    content: String(r.content),
    data: r.data ? JSON.stringify(r.data) : null,
    createdAt: String(r.created_at),
  };
}

export async function getPlayers(): Promise<PlayerEntry[]> {
  if (supabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("players")
      .select("*")
      .order("id", { ascending: false });
    if (error) throw new Error(error.message);
    return data.map(rowToPlayer);
  }
  return readDb().players;
}

export async function findPlayer(playerId: string): Promise<PlayerEntry | null> {
  if (supabaseConfigured && supabase) {
    const { data } = await supabase
      .from("players")
      .select("*")
      .ilike("player_id", playerId)
      .maybeSingle();
    return data ? rowToPlayer(data) : null;
  }
  return (
    readDb().players.find((p) => p.playerId.toLowerCase() === playerId.toLowerCase()) ?? null
  );
}

export async function addPlayer(
  input: Omit<PlayerEntry, "id" | "createdAt">,
): Promise<PlayerEntry> {
  if (supabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("players")
      .insert({
        player_id: input.playerId,
        name: input.name,
        level: input.level,
        note: input.note,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return rowToPlayer(data);
  }
  const db = readDb();
  const entry: PlayerEntry = { ...input, id: db.seq++, createdAt: new Date().toISOString() };
  db.players.unshift(entry);
  writeDb(db);
  return entry;
}

export async function getBuilds(characterId?: string): Promise<Build[]> {
  if (supabaseConfigured && supabase) {
    let q = supabase.from("builds").select("*").order("id", { ascending: false });
    if (characterId) q = q.eq("character_id", characterId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data.map(rowToBuild);
  }
  const builds = readDb().builds;
  return characterId ? builds.filter((b) => b.characterId === characterId) : builds;
}

export async function addBuild(
  input: Omit<Build, "id" | "createdAt">,
): Promise<Build> {
  if (supabaseConfigured && supabase) {
    let parsed: unknown = null;
    if (input.data) {
      try {
        parsed = JSON.parse(input.data);
      } catch {
        parsed = null;
      }
    }
    const { data, error } = await supabase
      .from("builds")
      .insert({
        character_id: input.characterId,
        name: input.name,
        content: input.content,
        data: parsed,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return rowToBuild(data);
  }
  const db = readDb();
  const entry: Build = {
    ...input,
    data: input.data ?? null,
    id: db.seq++,
    createdAt: new Date().toISOString(),
  };
  db.builds.unshift(entry);
  writeDb(db);
  return entry;
}
