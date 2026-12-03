import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const src = path.join(root, ".next");
const dest = path.join(root, "publish-next");

if (!fs.existsSync(src)) {
  console.error(".next tidak ditemukan — build gagal?");
  process.exit(1);
}

fs.rmSync(dest, { recursive: true, force: true });

try {
  fs.renameSync(src, dest);
  console.log("publish-next: .next dipindahkan (rename)");
} catch {
  fs.cpSync(src, dest, { recursive: true });
  fs.rmSync(src, { recursive: true, force: true });
  console.log("publish-next: .next disalin (copy)");
}
