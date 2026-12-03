import fs from "node:fs";

const kit = JSON.parse(fs.readFileSync("src/data/game/kit.json", "utf8"));
const kitText = JSON.parse(fs.readFileSync("src/data/game/kit-text.json", "utf8"));
const stats = JSON.parse(fs.readFileSync("src/data/game/stats.json", "utf8"));
const trees = JSON.parse(fs.readFileSync("src/data/game/trees.json", "utf8"));
const links = JSON.parse(fs.readFileSync("src/data/game/roster-links.json", "utf8"));

const vals = (o) => Object.values(o ?? {});
const CONDITIONAL = /WEAK|when|after|each|times|HP|critical|combo|ignition|turn|attacking|damage taken|ally|allies/i;

function parse(text) {
  const clean = String(text ?? "").replace(/<[^>]+>/g, " ");
  let patk = 0, matk = 0, dmg = 0;
  for (const m of clean.matchAll(/(increase|decrease|buff|debuff)\s+(PATK|MATK|ATK)\b[^%\d]*([\d.]+)\s*%/gi)) {
    const neg = /decrease|debuff/i.test(m[1]);
    const val = Number(m[3]) * (neg ? -1 : 1);
    if (m[2].toUpperCase() === "PATK") patk += val;
    else if (m[2].toUpperCase() === "MATK") matk += val;
    else { patk += val; matk += val; }
  }
  for (const m of clean.matchAll(/(increase|decrease)\s+(?:[A-Za-z]+\s+)?damage inflicted by\s*([\d.]+)\s*%/gi)) {
    dmg += Number(m[2]) * (/decrease/i.test(m[1]) ? -1 : 1);
  }
  return { patk, matk, dmg };
}

function buffs(heroId) {
  const ally = kit.allies[heroId];
  if (!ally) return [];
  const out = new Map();
  const add = (src, name, trigger, text) => {
    const body = String(text).replace(/\[[^\]]*\]/g, " ");
    if (/\bally\b|\ballies\b|target attribute|front row|back row/i.test(body)) return;
    const mods = parse(text);
    if (mods.patk === 0 && mods.matk === 0 && mods.dmg === 0) return;
    const key = src + ":" + name;
    const conditional = CONDITIONAL.test(trigger) || CONDITIONAL.test(String(text));
    if (out.has(key)) {
      const e = out.get(key);
      e.patk = Math.max(e.patk, mods.patk);
      e.matk = Math.max(e.matk, mods.matk);
      e.dmg = Math.max(e.dmg, mods.dmg);
      e.conditional = e.conditional && conditional;
    } else out.set(key, { name, trigger, ...mods, conditional, src });
  };
  const line = (l) => typeof l === "string" ? l : String(l.t ?? "").replace("%s", Object.values(l.v ?? {}).pop() ?? "");
  if (ally.trait) {
    const ov = kitText.allies?.[heroId]?.trait ?? {};
    for (const l of vals(ally.trait.lines)) add("trait", ov.name ?? ally.trait.name, ov.trigger ?? ally.trait.trigger, line(l));
    if (ally.trait.attached) for (const l of vals(ally.trait.attached.lines)) add("attached", ally.trait.attached.name, ally.trait.attached.trigger, line(l));
  }
  const treeId = stats.units[heroId]?.training?.tree;
  const tree = treeId && trees.trees[String(treeId)];
  if (tree) for (const p of vals(tree)) {
    if (!p.n || p.e == null) continue;
    const effect = String(trees.effects[p.e] ?? "");
    const trigger = effect.match(/\[([^\]]+)\]/)?.[1] ?? "";
    add("training", p.n, trigger, effect);
  }
  return [...out.values()];
}

const names = ["georg-calm-swordmaster", "hugo-blazing-wind-of-karaya", "riliu-boldhearted-friendship", "shapur-undefeated-azure-dragon", "georg-wandering-sword-master", "viki-time-skipping-girl", "diana-demon-god-heaven-breaker", "crowley-great-mage-of-100-runes"];
for (const slug of names) {
  const id = links[slug]?.heroId;
  if (!id) { console.log("skip", slug); continue; }
  const list = buffs(id);
  console.log(`\n== ${slug} — ${list.length} pasif`);
  for (const b of list) {
    console.log(`  [${b.src}${b.conditional ? "/bersyarat" : ""}] ${b.name}: ${b.patk ? b.patk + "%ATK " : ""}${b.matk ? b.matk + "%MATK " : ""}${b.dmg ? b.dmg + "%DMG" : ""}${b.trigger ? " | " + b.trigger : ""}`);
  }
}
