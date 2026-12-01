import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkPaths, resolveLocalReference } from "../scripts/check-paths.mjs";
import { runtimePaths } from "../src/shared/paths.js";

const root = fileURLToPath(new URL("../", import.meta.url));
test("源码、页面、文档与动态资源的本地路径均存在", async () => {
  assert((await checkPaths(root, { quiet: true })) > 30);
});
test("同一组资源路径适用于服务器根目录、GitHub Pages 子目录和本地文件", () => {
  for (const base of ["http://localhost:8099/", "https://example.com/dorm-prototype/", "file:///C:/demo/dorm-prototype/index.html"]) {
    for (const reference of ["dist/scene.js", "dist/interaction.js", "assets/styles/main.css", runtimePaths.osConfig,
      runtimePaths.builtinOs, runtimePaths.v86 + "v86.wasm"]) {
      const target = new URL(reference, base);
      assert(target.href.startsWith(new URL("./", base).href));
      assert(target.pathname.endsWith("/" + reference));
    }
  }
});
test("配置文件中的相对镜像地址继续相对首页解析", () => {
  const base = "https://example.com/dorm-prototype/";
  assert.equal(new URL("windows98.img", base).href, base + "windows98.img");
  assert.equal(runtimePaths.osConfig, "config/os-config.json");
});
test("路径检查拒绝站点根路径和越出项目的路径", () => {
  const index = path.join(root, "index.html");
  assert.throws(() => resolveLocalReference(root, index, "/dist/scene.js"));
  assert.throws(() => resolveLocalReference(root, index, "../outside.js"));
});
