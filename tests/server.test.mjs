import test from "node:test";
import assert from "node:assert/strict";
import { createStaticServer } from "../scripts/serve.mjs";

for (const prefix of ["/", "/dorm-prototype/"]) {
  test(`HTTP 资源和镜像分块请求：${prefix}`, async t => {
    const server = createStaticServer(undefined, { prefix });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
    const base = `http://127.0.0.1:${server.address().port}${prefix}`;
    for (const resource of ["", "dist/scene.js", "dist/interaction.js", "assets/styles/main.css", "config/os-config.json",
      "vendor/v86/libv86.js", "vendor/v86/v86.wasm", "vendor/v86/v86-fallback.wasm", "vendor/v86/seabios.bin",
      "vendor/v86/vgabios.bin", "vendor/os/kolibri.img"]) {
      const response = await fetch(base + resource);
      assert.equal(response.status, 200, resource);
      assert((await response.arrayBuffer()).byteLength > 0, resource);
      if (resource.endsWith(".wasm")) assert.equal(response.headers.get("content-type"), "application/wasm");
    }
    const range = await fetch(base + "vendor/os/kolibri.img", { headers: { Range: "bytes=0-511" } });
    assert.equal(range.status, 206);
    assert.equal(range.headers.get("content-range"), "bytes 0-511/1474560");
    assert.equal((await range.arrayBuffer()).byteLength, 512);
    const suffix = await fetch(base + "vendor/os/kolibri.img", { headers: { Range: "bytes=-512" } });
    assert.equal(suffix.status, 206);
    assert.equal((await suffix.arrayBuffer()).byteLength, 512);
    const head = await fetch(base + "vendor/v86/v86.wasm", { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    const invalid = await fetch(base + "vendor/os/kolibri.img", { headers: { Range: "bytes=9999999-" } });
    assert.equal(invalid.status, 416);
    assert.equal((await fetch(base + "missing.js")).status, 404);
    assert.equal((await fetch(base + ".git/config")).status, 403);
    assert.equal((await fetch(base, { method: "POST" })).status, 405);
  });
}
