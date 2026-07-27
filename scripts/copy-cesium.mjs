// Copies Cesium's static runtime assets into public/cesium so they can be served at
// CESIUM_BASE_URL="/cesium" (see SentinelGlobe.tsx). Runs on postinstall because these live in
// node_modules and would otherwise vanish on a fresh install. Kept out of git (see .gitignore).
import { existsSync, cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "cesium", "Build", "Cesium");
const dest = join(root, "public", "cesium");

if (!existsSync(src)) {
  console.warn("[copy-cesium] cesium not installed yet; skipping asset copy.");
  process.exit(0);
}

mkdirSync(dest, { recursive: true });
for (const dir of ["Assets", "Workers", "ThirdParty", "Widgets"]) {
  cpSync(join(src, dir), join(dest, dir), { recursive: true });
}
console.log("[copy-cesium] Cesium assets copied to public/cesium");
