import fs from "node:fs";
import path from "node:path";
import luaparse from "luaparse";

const ROOT = path.resolve(import.meta.dirname, "..");
const SCRAPE = path.join(ROOT, ".scrape");
const OUT = path.join(ROOT, "src", "data", "game");

const MODULES = [
  { out: "kit.json", src: "battle_kit_data.json" },
  { out: "kit-text.json", src: "battle_kit_text.json" },
  { out: "tree-text.json", src: "training_text.json" },
  { out: "trees.json", src: "training_skill_tree_data.json" },
  { out: "tree-map.json", src: "training_skill_tree_map.json" },
  { out: "stats.json", src: "stat_range_data.json" },
  { out: "equipment.json", src: "equipment_data.json" },
  { out: "weapon.json", src: "weapon_data.json" },
  { out: "hero-id.json", src: "hero_id_data.json" },
  { out: "library.json", src: "character_library.json" },
];

class Scope {
  constructor() {
    this.map = new Map();
  }
  get(name) {
    return this.map.get(name) ?? null;
  }
}

function unescapeLua(raw) {
  const long = raw.match(/^\[(=*)\[/);
  if (long) {
    const n = long[1].length;
    return raw.slice(2 + n, -(2 + n));
  }
  const body = raw.slice(1, -1);
  let out = "";
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c !== "\\") {
      out += c;
      continue;
    }
    const next = body[++i];
    if (next === undefined) break;
    switch (next) {
      case "n": out += "\n"; break;
      case "t": out += "\t"; break;
      case "r": out += "\r"; break;
      case "a": out += "\x07"; break;
      case "b": out += "\b"; break;
      case "f": out += "\f"; break;
      case "v": out += "\v"; break;
      case "\n": out += "\n"; break;
      case "z":
        while (" \t\r\n".includes(body[i + 1])) i++;
        break;
      case "x":
        out += String.fromCharCode(parseInt(body.substr(i + 1, 2), 16));
        i += 2;
        break;
      default:
        if (/[0-9]/.test(next)) {
          let d = next;
          while (/[0-9]/.test(body[i + 1]) && d.length < 3) d += body[++i];
          out += String.fromCharCode(parseInt(d, 10));
        } else {
          out += next;
        }
    }
  }
  return out;
}

function value(node, scope) {
  switch (node.type) {
    case "StringLiteral":
      return unescapeLua(node.raw);
    case "NumericLiteral":
      return node.value;
    case "BooleanLiteral":
      return node.value;
    case "NilLiteral":
      return null;
    case "UnaryExpression":
      return -value(node.argument, scope);
    case "Identifier":
      return scope.get(node.name);
    case "TableConstructorExpression": {
      const t = {};
      let idx = 0;
      for (const f of node.fields) {
        if (f.type === "TableValue") {
          t[++idx] = value(f.value, scope);
        } else if (f.type === "TableKeyString") {
          t[f.key.name] = value(f.value, scope);
        } else if (f.type === "TableKey") {
          t[String(value(f.key, scope))] = value(f.value, scope);
        }
      }
      return t;
    }
    default:
      throw new Error(`Node Lua tidak didukung: ${node.type}`);
  }
}

function evalBody(lua) {
  const ast = luaparse.parse(lua, { comments: false, luaVersion: "5.1" });
  const scope = new Scope();
  for (const stmt of ast.body) {
    if (stmt.type === "LocalStatement") {
      stmt.variables.forEach((v, i) => {
        const init = stmt.init?.[i];
        if (init) scope.map.set(v.name, value(init, scope));
      });
    } else if (stmt.type === "ReturnStatement") {
      const arg = stmt.arguments?.[0];
      if (!arg) throw new Error("Return tanpa nilai");
      return value(arg, scope);
    }
  }
  throw new Error("Tidak ada return di level atas");
}

fs.mkdirSync(OUT, { recursive: true });
for (const m of MODULES) {
  const raw = JSON.parse(fs.readFileSync(path.join(SCRAPE, m.src), "utf8"));
  const lua = raw.parse.wikitext["*"];
  const data = evalBody(lua);
  const outPath = path.join(OUT, m.out);
  fs.writeFileSync(outPath, JSON.stringify(data));
  const kb = Math.round(fs.statSync(outPath).size / 1024);
  const count = Object.keys(data).length;
  console.log(`${m.out}: ${kb} KB, ${count} kunci teratas`);
}
