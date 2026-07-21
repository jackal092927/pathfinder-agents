import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import planHandler, { MODEL } from "./api/plan.mjs";

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const PORT = normalizePort(process.env.PORT);

const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".gif", "image/gif"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
]);

function normalizePort(value) {
  const parsed = Number.parseInt(value ?? "3000", 10);
  return Number.isInteger(parsed) && parsed > 0 && parsed < 65_536 ? parsed : 3000;
}

function sendJson(res, status, value) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(JSON.stringify(value));
}

async function serveStatic(urlPath, req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("allow", "GET, HEAD");
    return sendJson(res, 405, { error: { code: "METHOD_NOT_ALLOWED", message: "Use GET or HEAD." } });
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(urlPath);
  } catch {
    return sendJson(res, 400, { error: { code: "INVALID_PATH", message: "Invalid URL path." } });
  }

  const relativePath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
  const filePath = path.resolve(PUBLIC_DIR, relativePath);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    return sendJson(res, 403, { error: { code: "FORBIDDEN", message: "Path is outside the public directory." } });
  }

  try {
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error("Not a file");
    const content = await readFile(filePath);
    res.writeHead(200, {
      "content-type": mimeTypes.get(path.extname(filePath).toLowerCase()) ?? "application/octet-stream",
      "content-length": content.length,
      "cache-control": filePath.endsWith("index.html") ? "no-cache" : "public, max-age=300",
      "x-content-type-options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch {
    sendJson(res, 404, { error: { code: "NOT_FOUND", message: "That page was not found." } });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://${req.headers.host ?? `localhost:${PORT}`}`);

    if (url.pathname === "/api/health") {
      if (req.method !== "GET") {
        res.setHeader("allow", "GET");
        return sendJson(res, 405, { error: { code: "METHOD_NOT_ALLOWED", message: "Use GET /api/health." } });
      }
      return sendJson(res, 200, {
        ok: true,
        service: "Pathfinder Agents",
        mode: process.env.OPENAI_API_KEY ? "live-ready" : "demo-ready",
        model: process.env.OPENAI_API_KEY ? MODEL : "deterministic-demo-v1",
      });
    }

    if (url.pathname === "/api/plan") {
      return await planHandler(req, res);
    }

    return await serveStatic(url.pathname, req, res);
  } catch {
    return sendJson(res, 500, { error: { code: "SERVER_ERROR", message: "The local server encountered an error." } });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  const mode = process.env.OPENAI_API_KEY ? `live AI (${MODEL})` : "deterministic demo";
  console.log(`Pathfinder Agents is running at http://localhost:${PORT} in ${mode} mode.`);
});

export { server };
