#!/usr/bin/env node
/**
 * Starts the Next.js standalone server (server.js from `next build` with output: "standalone").
 *
 *   PORTFOLIO_BIND  address to listen on (default 127.0.0.1: only processes in the same container
 *                   app replica, i.e. Blog Writer's gateway, can reach the site)
 *   PORT            port (default 3000)
 *
 * In the container image this file sits next to server.js. In a checkout it runs
 * .next/standalone/server.js after `npm run build`, copying the static files and public/ next to
 * it first (the Dockerfile does that for the image).
 *
 * Once the server answers, it requests /blog and / once, so the blog and GitHub caches are warm
 * before the gateway sends traffic (PORTFOLIO_WARMUP=0 turns that off).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

function fail(message) {
  console.error(`[start] ${message}`);
  process.exit(1);
}

const bind = (process.env.PORTFOLIO_BIND ?? "").trim() || "127.0.0.1";
const port = (process.env.PORT ?? "").trim() || "3000";
if (!/^[A-Za-z0-9.:-]+$/u.test(bind)) fail(`PORTFOLIO_BIND must be an address such as 127.0.0.1, not ${JSON.stringify(bind)}`);
if (!/^\d{1,5}$/u.test(port) || Number(port) < 1 || Number(port) > 65535) fail(`PORT must be a port number, not ${JSON.stringify(port)}`);

// server.js listens on HOSTNAME:PORT. Container runtimes set HOSTNAME to the container's own host
// name, so it is always overridden here.
process.env.HOSTNAME = bind;
process.env.PORT = port;
// Keep idle connections from the gateway open longer than its pool keeps them (Node's default is
// 5 s, httpx's pool expiry too), so the server is never the side that closes a connection about to
// be reused. Below Node's 60 s headers timeout.
process.env.KEEP_ALIVE_TIMEOUT ||= "30000";

let server = path.join(here, "server.js");
if (!fs.existsSync(server)) {
  const standalone = path.join(here, ".next", "standalone");
  server = path.join(standalone, "server.js");
  if (!fs.existsSync(server)) fail("no standalone server: run `npm run build` first");
  // `next build` leaves these out of the standalone directory.
  for (const [from, to] of [
    [path.join(here, ".next", "static"), path.join(standalone, ".next", "static")],
    [path.join(here, "public"), path.join(standalone, "public")],
  ]) {
    if (!fs.existsSync(to)) fs.cpSync(from, to, { recursive: true });
  }
}

await import(pathToFileURL(server).href);

async function warmUp() {
  const host = bind.includes(":") ? `[${bind}]` : bind === "0.0.0.0" ? "127.0.0.1" : bind;
  const origin = `http://${host}:${port}`;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      if ((await fetch(`${origin}/_bw/health`, { signal: AbortSignal.timeout(2000) })).ok) break;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  for (const page of ["/blog", "/"]) {
    try {
      const response = await fetch(`${origin}${page}`, { signal: AbortSignal.timeout(60_000) });
      await response.arrayBuffer();
      console.log(`[start] warm-up ${page}: ${response.status}`);
    } catch (error) {
      console.warn(`[start] warm-up ${page} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

if ((process.env.PORTFOLIO_WARMUP ?? "").trim() !== "0") void warmUp();
