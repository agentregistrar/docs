#!/usr/bin/env node
/**
 * Stage Astro's static `dist/` build under `.cf-dist/docs/` for Cloudflare
 * Workers Static Assets mounted at `agentregistrar.dev/docs/*`.
 *
 * Workers Static Assets looks for `_headers` and `_redirects` at the asset
 * directory root (`.cf-dist/`), while HTML/JS/CSS/agent artifacts live under
 * `.cf-dist/docs/` to match `base: "/docs"`.
 */

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const DIST = join(ROOT, "dist");
const CF_DIST = join(ROOT, ".cf-dist");
const DOCS_DIST = join(CF_DIST, "docs");

if (!existsSync(DIST)) {
  console.error("stage-cf-assets: dist/ is missing. Run `astro build` first.");
  process.exit(1);
}

rmSync(DOCS_DIST, { recursive: true, force: true });
mkdirSync(DOCS_DIST, { recursive: true });

for (const entry of readdirSync(DIST)) {
  if (entry === "_headers" || entry === "_redirects") continue;
  cpSync(join(DIST, entry), join(DOCS_DIST, entry), { recursive: true });
}

for (const rootFile of ["_headers", "_redirects"]) {
  const src = join(DIST, rootFile);
  const dest = join(CF_DIST, rootFile);
  if (existsSync(src)) {
    cpSync(src, dest);
  }
}

console.log("stage-cf-assets: staged dist/ -> .cf-dist/docs/ (+ _headers, _redirects)");
