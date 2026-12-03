import fs from "node:fs";
import path from "node:path";

const p = path.join(
  process.cwd(),
  ".netlify/plugins/node_modules/@netlify/plugin-nextjs/dist/build/content/static.js",
);

if (!fs.existsSync(p)) {
  console.error("plugin tidak ditemukan:", p);
  process.exit(1);
}

let s = fs.readFileSync(p, "utf8");

const oldPublish = `var publishStaticDir = async (ctx) => {
  try {
    await rm(ctx.tempPublishDir, { recursive: true, force: true });
    await mkdir(basename(ctx.tempPublishDir), { recursive: true });
    await rename(ctx.publishDir, ctx.tempPublishDir);
    await rename(ctx.staticDir, ctx.publishDir);
  } catch (error) {
    ctx.failBuild("Failed publishing static content", error instanceof Error ? { error } : {});
  }
};`;

const newPublish = `var publishStaticDir = async (ctx) => {
  try {
    await rm(ctx.tempPublishDir, { recursive: true, force: true });
    await mkdir(ctx.tempPublishDir, { recursive: true });
    await cp(ctx.publishDir, ctx.tempPublishDir, { recursive: true, force: true });
    await rm(ctx.publishDir, { recursive: true, force: true });
    await cp(ctx.staticDir, ctx.publishDir, { recursive: true, force: true });
  } catch (error) {
    ctx.failBuild("Failed publishing static content", error instanceof Error ? { error } : {});
  }
};`;

const oldUnpublish = `var unpublishStaticDir = async (ctx) => {
  try {
    if (existsSync(ctx.tempPublishDir)) {
      await rename(ctx.publishDir, ctx.staticDir);
      await rename(ctx.tempPublishDir, ctx.publishDir);
    }
  } catch {
  }
};`;

const newUnpublish = `var unpublishStaticDir = async (ctx) => {
  try {
    if (existsSync(ctx.tempPublishDir)) {
      await rm(ctx.staticDir, { recursive: true, force: true });
      await cp(ctx.publishDir, ctx.staticDir, { recursive: true, force: true });
      await rm(ctx.publishDir, { recursive: true, force: true });
      await cp(ctx.tempPublishDir, ctx.publishDir, { recursive: true, force: true });
    }
  } catch {
  }
};`;

if (!s.includes(oldPublish)) {
  if (s.includes("await cp(ctx.publishDir, ctx.tempPublishDir")) {
    console.log("plugin sudah dipatch sebelumnya (skip)");
    process.exit(0);
  }
  console.error("pola publishStaticDir tidak cocok");
  process.exit(1);
}
s = s.replace(oldPublish, newPublish);
if (s.includes(oldUnpublish)) s = s.replace(oldUnpublish, newUnpublish);

fs.writeFileSync(p, s);
console.log("plugin dipatch: rename -> copy");
