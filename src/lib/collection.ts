import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export type UnitEntry = { stars: number; level: number };
export type Collection = Record<string, UnitEntry>;

const DIR = path.join(process.cwd(), "data", "collections");

function userPath(userId: string) {
  fs.mkdirSync(DIR, { recursive: true });
  return path.join(DIR, `${crypto.createHash("sha256").update(userId).digest("hex").slice(0, 24)}.json`);
}

export async function readCollection(userId: string): Promise<Collection> {
  if (supabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("collections")
      .select("character_id, stars, level")
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    const out: Collection = {};
    for (const r of data) {
      out[String(r.character_id)] = { stars: Number(r.stars), level: Number(r.level) };
    }
    return out;
  }
  try {
    return JSON.parse(fs.readFileSync(userPath(userId), "utf8"));
  } catch {
    return {};
  }
}

export async function writeCollection(userId: string, collection: Collection) {
  if (supabaseConfigured && supabase) {
    const rows = Object.entries(collection).map(([character_id, e]) => ({
      user_id: userId,
      character_id,
      stars: e.stars,
      level: e.level,
    }));
    const { error } = await supabase
      .from("collections")
      .upsert(rows, { onConflict: "user_id,character_id" });
    if (error) throw new Error(error.message);
    return;
  }
  fs.writeFileSync(userPath(userId), JSON.stringify(collection, null, 2));
}
