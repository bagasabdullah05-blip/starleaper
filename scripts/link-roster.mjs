import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const G = (n) => path.join(ROOT, "src", "data", "game", n);
const read = (n) => JSON.parse(fs.readFileSync(G(n), "utf8"));

const characters = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src", "data", "characters.json"), "utf8"),
);
const heroes = read("hero-id.json").heroes;
const treeMap = read("tree-map.json");

const tags = new Set();
for (const h of Object.values(heroes)) {
  const m = h.name.match(/<[^>]+>/g);
  if (m) m.forEach((t) => tags.add(t));
}
console.log("tag di nama:", [...tags].join(", "));

const TAG_FIX = {
  "<heroname>": "Hero",
  "<heroname1>": "Suikoden I Hero",
  "<heroname2>": "Suikoden II Hero",
};

const ALIAS = {
  "Hugo: Blazing Wind of Karaya": "312209001",
  "Miakis: The Princess's Twin Blades": "312474001",
  "Nanami: Riliu's Devoted Sister": "312128002",
  "RanRan: Ran of Lightning": "310013003",
  "Riliu: Boldhearted Friendship": "312108002",
  "Suikoden I Hero: Bearer of Liberation": "312001001",
  "Suikoden II Hero: Bright Shield's Inheritor": "312108001",
};

// Kandidat kunci: nama dengan tag diganti Hero, dan aslinya
function candidateKeys(id, h) {
  const keys = new Set();
  const base = `${h.name}: ${h.title}`;
  keys.add(base);
  let replaced = base;
  for (const t of tags) replaced = replaced.split(t).join(TAG_FIX[t] ?? "Hero");
  keys.add(replaced);
  if (h.qualifier) keys.add(`${replaced} (${h.qualifier})`);
  return keys;
}

const byKey = new Map();
for (const [id, h] of Object.entries(heroes)) {
  for (const k of candidateKeys(id, h)) {
    if (!byKey.has(k)) byKey.set(k, id);
  }
}

const links = {};
let missing = [];
for (const c of characters) {
  const key = `${c.name}: ${c.title}`;
  let id = ALIAS[key] ?? byKey.get(key);
  if (!id) {
    const alt = byKey.get(`${c.name}: ${c.title} (Guest)`);
    if (alt) id = alt;
  }
  if (id) {
    links[c.id] = { heroId: id, name: key };
  } else {
    missing.push(key);
  }
}

fs.writeFileSync(G("roster-links.json"), JSON.stringify(links));
console.log(`terhubung: ${Object.keys(links).length}/${characters.length}`);
if (missing.length) console.log("tidak ketemu:", missing.join(" | "));
