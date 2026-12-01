import assert from "node:assert/strict";
import { access, readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runtimePaths } from "../src/shared/paths.js";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const isLocal = value => value && !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value);

export function resolveLocalReference(root, from, reference) {
  const relative = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
  assert(!relative.startsWith("/"), `不要使用站点根路径（GitHub Pages 子目录会失效）: ${reference}`);
  const target = path.resolve(path.dirname(from), relative);
  const within = path.relative(root, target);
  assert(within !== ".." && !within.startsWith(`..${path.sep}`) && !path.isAbsolute(within), `路径越出项目: ${reference}`);
  return target;
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(entry => entry.isDirectory()
    ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]));
  return groups.flat();
}

export async function checkPaths(root = projectRoot, { quiet = false } = {}) {
  let checked = 0;
  async function check(from, reference) {
    if (!isLocal(reference)) return;
    const target = resolveLocalReference(root, from, reference);
    try {
      await access(target);
    } catch {
      throw new Error(`${path.relative(root, from)} 引用了不存在的文件: ${reference}`);
    }
    checked++;
  }
  const indexPath = path.join(root, "index.html");
  const html = await readFile(indexPath, "utf8");
  for (const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) await check(indexPath, match[1]);
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/g)];
  assert.deepEqual(scripts.map(match => match[1]), ["dist/scene.js", "dist/interaction.js"], "场景必须先于交互脚本加载");
  assert(scripts.every(match => /\bdefer\b/.test(match[0])), "运行脚本需要 defer 等待页面就绪");

  for (const filename of await walk(path.join(root, "src"))) {
    if (!filename.endsWith(".js")) continue;
    const source = await readFile(filename, "utf8");
    for (const match of source.matchAll(/\b(?:from\s*|import\s*)["'](\.[^"']+)["']/g)) await check(filename, match[1]);
  }
  for (const filename of await walk(path.join(root, "assets"))) {
    if (!filename.endsWith(".css")) continue;
    const source = await readFile(filename, "utf8");
    for (const match of source.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) await check(filename, match[1]);
  }
  const documents = [path.join(root, "README.md"), ...await walk(path.join(root, "docs")),
    ...await walk(path.join(root, "vendor"))].filter(filename => filename.endsWith(".md"));
  for (const filename of documents) {
    const source = await readFile(filename, "utf8");
    for (const match of source.matchAll(/\]\(([^)\s]+)\)/g)) await check(filename, match[1]);
  }
  for (const resource of [runtimePaths.osConfig, runtimePaths.builtinOs,
    ...["libv86.js", "v86.wasm", "v86-fallback.wasm", "seabios.bin", "vgabios.bin"].map(name => runtimePaths.v86 + name),
    "vendor/three/LICENSE.txt", "vendor/v86/LICENSE", "vendor/os/NOTICE.md"]) {
    await check(indexPath, resource);
  }
  const config = JSON.parse(await readFile(path.join(root, runtimePaths.osConfig), "utf8"));
  for (const key of ["hda", "state"]) if (config[key]) await check(indexPath, config[key]);
  assert.equal((await stat(path.join(root, runtimePaths.builtinOs))).size, 1474560, "内置软盘镜像大小异常");
  for (const name of ["v86.wasm", "v86-fallback.wasm"]) {
    const bytes = await readFile(path.join(root, runtimePaths.v86, name));
    assert.equal(bytes.subarray(0, 4).toString("hex"), "0061736d", `${name} 不是有效的 WASM 文件`);
  }
  if (!quiet) console.log(`路径检查通过：${checked} 处引用，入口顺序、系统配置、第三方运行文件均正常。`);
  return checked;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await checkPaths();
