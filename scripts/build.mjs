import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { checkPaths } from "./check-paths.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const shared = {
  absWorkingDir: root,
  bundle: true,
  format: "iife",
  platform: "browser",
  minify: true,
  legalComments: "inline",
  logLevel: "info"
};

// Preserve the existing script order and DormScene browser interface.
await build({ ...shared, entryPoints: ["src/scene/index.js"], globalName: "DormScene", outfile: "dist/scene.js" });
await build({ ...shared, entryPoints: ["src/interaction/index.js"], outfile: "dist/interaction.js" });
await checkPaths(root);
