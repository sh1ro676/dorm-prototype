import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8", ".wasm": "application/wasm" };

// Local preview only. Range requests also allow v86 to load large user images.
export function createStaticServer(root = projectRoot, { prefix = "/" } = {}) {
  if (!prefix.startsWith("/") || !prefix.endsWith("/")) throw new Error("prefix 必须以 / 开始和结束");
  return createServer(async (request, response) => {
    try {
      if (!["GET", "HEAD"].includes(request.method)) {
        response.writeHead(405, { Allow: "GET, HEAD" }).end();
        return;
      }
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      if (!pathname.startsWith(prefix)) { response.writeHead(404).end(); return; }
      const resource = pathname.slice(prefix.length) || "index.html";
      const filename = path.resolve(root, resource);
      const relative = path.relative(root, filename);
      if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) ||
        relative.split(/[\\/]/).some(part => part.startsWith(".") || part === "node_modules")) {
        response.writeHead(403).end(); return;
      }
      const info = await stat(filename);
      if (!info.isFile()) { response.writeHead(404).end(); return; }
      const headers = { "Content-Type": types[path.extname(filename)] || "application/octet-stream",
        "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
      let start = 0, end = info.size - 1, status = 200;
      if (request.headers.range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
        if (match && (match[1] || match[2])) {
          if (!match[1]) start = Math.max(0, info.size - Number(match[2]));
          else {
            start = Number(match[1]);
            end = match[2] ? Math.min(Number(match[2]), end) : end;
          }
        }
        if (!match || (!match[1] && !match[2]) || start > end || start >= info.size || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
          response.writeHead(416, { "Content-Range": `bytes */${info.size}` }).end(); return;
        }
        status = 206;
        headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
      }
      headers["Content-Length"] = Math.max(0, end - start + 1);
      response.writeHead(status, headers);
      if (request.method === "HEAD" || info.size === 0) response.end();
      else createReadStream(filename, { start, end }).on("error", () => response.destroy()).pipe(response);
    } catch (error) {
      response.writeHead(error.code === "ENOENT" || error.code === "ENOTDIR" ? 404 : 400).end();
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8099);
  const server = createStaticServer(projectRoot, { prefix: process.env.PREVIEW_PREFIX || "/" });
  server.listen(port, "127.0.0.1", () => console.log(`本地预览：http://127.0.0.1:${port}${process.env.PREVIEW_PREFIX || "/"}`));
  server.on("error", error => { console.error(error.message); process.exitCode = 1; });
}
