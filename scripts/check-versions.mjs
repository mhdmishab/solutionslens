// Verifies every pinned version in package.json exists on the npm registry.
// Run BEFORE `npm install`:  node scripts/check-versions.mjs
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const all = { ...pkg.dependencies, ...pkg.devDependencies };
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
let failed = 0;

for (const [name, version] of Object.entries(all)) {
  try {
    const out = execFileSync(npm, ["view", `${name}@${version}`, "version"], {
      encoding: "utf8",
      shell: process.platform === "win32",
    }).trim();
    if (out.split("\n").map((s) => s.trim().replace(/^.*'(.*)'$/, "$1")).includes(version)) {
      console.log(`ok    ${name}@${version}`);
    } else {
      throw new Error("not found");
    }
  } catch {
    failed += 1;
    let latest = "?";
    try {
      latest = execFileSync(npm, ["view", name, "version"], {
        encoding: "utf8",
        shell: process.platform === "win32",
      }).trim();
    } catch {
      latest = "unreachable";
    }
    console.log(`MISS  ${name}@${version}  -> latest is ${latest}. Update package.json to that exact version.`);
  }
}

if (failed > 0) {
  console.log(`\n${failed} pinned version(s) missing. Fix them, then run npm install.`);
  process.exit(1);
}
console.log("\nAll pinned versions exist on the registry.");
