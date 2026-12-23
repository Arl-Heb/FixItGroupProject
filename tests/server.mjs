// serves the site for the tests with the same headers Vercel adds, read from
// vercel.json, so a header that would break the live site breaks the tests first
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const SITE = process.env.SITE_DIR || join(import.meta.dirname, "..");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml"
};

async function headersFor(path) {
  const config = JSON.parse(await readFile(join(SITE, "vercel.json"), "utf8").catch(() => '{"headers":[]}'));
  const headers = {};
  for (const rule of config.headers) {
    if (!new RegExp(`^${rule.source}$`).test(path)) continue;
    for (const { key, value } of rule.headers) {
      // the practice database runs on this computer, so the page has to be allowed to reach it
      headers[key] = value.replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080");
    }
  }
  return headers;
}

createServer(async (request, response) => {
  let path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  if (path.endsWith("/")) path += "index.html";
  const file = normalize(join(SITE, path));
  try {
    if (!file.startsWith(normalize(SITE))) throw new Error("outside the site");
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", ...await headersFor(path) });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(Number(process.env.PORT || 4173), "127.0.0.1");
