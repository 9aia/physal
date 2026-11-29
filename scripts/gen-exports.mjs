#!/usr/bin/env bun
/**
 * gen-exports — regenerate the root package.json `exports` map from
 * the packages directory (one package.json per subdir).
 *
 * physal distributes as ONE git-dep package (@physal/framework):
 * bun/npm git deps resolve the repo ROOT package only, so every
 * physal subpath must be an export of the root. This script keeps
 * that map mechanical — dry-run by default, --apply writes.
 *
 *   bun scripts/gen-exports.mjs          # print planned exports
 *   bun scripts/gen-exports.mjs --apply  # write package.json
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const PACKAGES_DIR = join(ROOT, "packages");
const PKG_JSON = join(ROOT, "package.json");
const APPLY = process.argv.includes("--apply");

const dirs = readdirSync(PACKAGES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const entries = {};
for (const dir of dirs) {
  const pkgPath = join(PACKAGES_DIR, dir, "package.json");
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  } catch {
    console.log(`skip ${dir}: no readable package.json`);
    continue;
  }
  // Distribution subpath = directory name (packages/foo → ./foo).
  entries[`./${dir}`] = `./packages/${dir}/src/index.ts`;
  // Wildcard subpaths for packages that expose more than index.
  const exp = pkg.exports ?? {};
  for (const key of Object.keys(exp)) {
    if (key === ".") continue;
    const target = typeof exp[key] === "string" ? exp[key] : exp[key]?.default;
    if (typeof target !== "string" || !target.startsWith("./src/")) continue;
    entries[`./${dir}${key.replace(/^\./, "")}`] =
      `./packages/${dir}/${target.replace(/^\.\//, "")}`;
  }
  // Optional packages/<dir>/physal.exports.json — a JSON object of
  // EXTRA root-level export entries (subpath → target or [targets])
  // for packages whose layout doesn't fit the src/index.ts convention
  // (e.g. packages/ui, which mirrors a multi-package design system).
  const extraPath = join(PACKAGES_DIR, dir, "physal.exports.json");
  if (existsSync(extraPath)) {
    const extra = JSON.parse(readFileSync(extraPath, "utf8"));
    for (const [key, target] of Object.entries(extra)) {
      if (typeof target !== "string" && !Array.isArray(target)) continue;
      entries[key] = target;
    }
  }
}

const pkg = JSON.parse(readFileSync(PKG_JSON, "utf8"));
const current = pkg.exports ?? {};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const missing = Object.entries(entries).filter(([k, v]) => !same(current[k], v));
const extra = Object.keys(current).filter((k) => !(k in entries));

console.log(`${dirs.length} packages scanned`);
for (const [k, v] of missing) console.log(`+ ${k} -> ${v}`);
for (const k of extra) console.log(`- ${k} (stale)`);
if (!missing.length && !extra.length) {
  console.log("exports up to date");
  process.exit(0);
}
if (!APPLY) {
  console.log("dry-run — pass --apply to write");
  process.exit(0);
}
pkg.exports = { ...entries };
writeFileSync(PKG_JSON, JSON.stringify(pkg, null, "\t") + "\n");
console.log("package.json exports updated");
