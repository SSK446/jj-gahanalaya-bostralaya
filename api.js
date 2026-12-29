/* Static site server for JJ Gahanalaya and Bostralaya. */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const BASE_DIR = __dirname;
const PORT = Number(process.env.PORT) || 5000;

/* ---------- static file serving ---------- */

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function isInsideBaseDir(candidate) {
  const resolved = path.resolve(candidate);
  return resolved === BASE_DIR || resolved.startsWith(BASE_DIR + path.sep);
}

function serveStaticFile(res, relPath) {
  // relPath is the URL path without the leading slash
  if (relPath === ".env" || relPath.endsWith("/.env")) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const fullPath = path.resolve(BASE_DIR, relPath);
  if (!isInsideBaseDir(fullPath) || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  res.writeHead(200, { "Content-Type": mime });
  fs.createReadStream(fullPath).pipe(res);
}

function serveIndex(res) {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  fs.createReadStream(path.join(BASE_DIR, "index.html")).pipe(res);
}

/* ---------- request routing ---------- */

const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, "http://localhost");
  } catch (err) {
    res.writeHead(400);
    res.end();
    return;
  }
  const pathname = url.pathname;

  if (req.method === "GET" && !pathname.startsWith("/api/")) {
    if (pathname === "/" || pathname.endsWith("/")) {
      serveIndex(res);
      return;
    }
    const relPath = decodeURIComponent(pathname.slice(1));
    serveStaticFile(res, relPath);
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

if (require.main === module) {
  server.listen(PORT, "0.0.0.0", () => {
    console.log("JJ Gahanalaya and Bostralaya backend listening on port " + PORT);
  });
}

module.exports = server;
