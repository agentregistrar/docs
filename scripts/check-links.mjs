#!/usr/bin/env node
/**
 * Link gate for the built site (manual; no test framework).
 *
 * The Nimbus lint rules read `.mdx` sources, so they never see the generated
 * protocol pages. This gate runs over `dist/` after `astro build`: every
 * internal href (including the absolute docs origin used by generated pages)
 * must resolve to a built file, and every fragment must name an element id on
 * the target page. A planted dead link in a generated page therefore fails
 * `pnpm build`.
 *
 * Run with:
 *
 *   pnpm check:links
 *
 * Exit code 0 = clean, 1 = broken links. This is a review gate, not a test.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const CF_DIST = join(ROOT, ".cf-dist");
const DOCS_DIST = join(CF_DIST, "docs");
const SITE_ORIGIN = "https://agentregistrar.dev";
const SITE_HOST = new URL(SITE_ORIGIN).host;
const DOCS_BASE = "/docs";

if (!existsSync(DOCS_DIST)) {
  console.error("check:links: .cf-dist/docs is missing. Run `pnpm build` first.");
  process.exit(1);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_match, code) =>
      String.fromCodePoint(Number.parseInt(code, 10)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    );
}

function decodePath(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Redirect sources from the emitted Workers `_redirects` file. */
const redirects = new Map();
const redirectSources = new Set();
const redirectsFile = join(CF_DIST, "_redirects");
if (existsSync(redirectsFile)) {
  for (const line of readFileSync(redirectsFile, "utf8").split("\n")) {
    const [from, to] = line.trim().split(/\s+/);
    if (from?.startsWith("/") && to) {
      const cleanFrom = from.replace(/\/$/, "") || "/";
      redirectSources.add(cleanFrom);
      if (to.startsWith("/")) {
        redirects.set(cleanFrom, to);
      }
    }
  }
}

const htmlFiles = walk(DOCS_DIST).filter((file) => extname(file) === ".html");
const anchorCache = new Map();

function anchorIds(file) {
  if (!anchorCache.has(file)) {
    const html = readFileSync(file, "utf8");
    const ids = new Set(
      [...html.matchAll(/\bid="([^"]*)"/g)].map((match) =>
        decodeEntities(match[1]),
      ),
    );
    anchorCache.set(file, ids);
  }
  return anchorCache.get(file);
}

function sitePath(file) {
  const rel = relative(CF_DIST, file).split("\\").join("/");
  return `/${rel}`.replace(/\/index\.html$/, "/");
}

function candidatesFor(pathname) {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return [join(CF_DIST, "index.html")];
  const exact = join(CF_DIST, clean);
  const list = [];
  if (existsSync(exact) && statSync(exact).isFile()) list.push(exact);
  list.push(join(CF_DIST, clean, "index.html"));
  list.push(join(CF_DIST, `${clean}.html`));
  const redirected = redirects.get(clean);
  if (redirected) list.unshift(...candidatesFor(redirected.split("#")[0]));
  return list;
}

/**
 * Resolve one href to a built file. Returns `null` when the link is external
 * or non-navigational, otherwise `{ file, fragment, href }`.
 */
function resolveHref(href, fromFile) {
  const raw = decodeEntities(href.trim());
  if (
    !raw ||
    raw.startsWith("#") ||
    raw.startsWith("//") ||
    /^(?:mailto|tel|javascript|data):/i.test(raw)
  ) {
    if (raw.startsWith("#")) {
      return { file: fromFile, fragment: raw.slice(1), href: raw };
    }
    return null;
  }

  let url;
  try {
    url = new URL(raw, `${SITE_ORIGIN}${sitePath(fromFile)}`);
  } catch {
    return { file: null, fragment: "", href: raw };
  }
  if (url.host !== SITE_HOST) return null;
  const pathname = decodePath(url.pathname);
  const isDocsPath = pathname === DOCS_BASE || pathname.startsWith(`${DOCS_BASE}/`);
  if (!isDocsPath) {
    const isRootRelative = raw.startsWith("/") && !raw.startsWith("//");
    return isRootRelative ? { file: null, fragment: "", href: raw } : null;
  }
  const resolved = candidatesFor(pathname);
  const file = resolved.find((candidate) => existsSync(candidate));
  return {
    file: file ?? null,
    fragment: url.hash ? decodePath(url.hash.slice(1)) : "",
    href: raw,
  };
}

const problems = [];
let checked = 0;
let checkedPages = 0;

for (const [from, to] of redirects) {
  checked += 1;
  const resolved = candidatesFor(to.split("#")[0]);
  if (!resolved.some((candidate) => existsSync(candidate))) {
    problems.push(`_redirects: ${from} -> ${to} (no built file)`);
  }
}

for (const file of htmlFiles) {
  const pageClean = sitePath(file).replace(/\/$/, "") || "/";
  // Workers Static Assets matches `_redirects` before serving Astro's
  // fallback meta-refresh stub HTML files (whose internal href lacks base).
  if (redirectSources.has(pageClean)) continue;
  checkedPages += 1;
  const html = readFileSync(file, "utf8");
  const rel = relative(ROOT, file);
  for (const match of html.matchAll(/\bhref="([^"]*)"/g)) {
    const target = resolveHref(match[1], file);
    if (!target) continue;
    checked += 1;
    if (!target.file) {
      const line = html.slice(0, match.index).split("\n").length;
      problems.push(`${rel}:${line}: ${target.href} -> no built file`);
      continue;
    }
    if (
      target.fragment &&
      extname(target.file) === ".html" &&
      !anchorIds(target.file).has(target.fragment)
    ) {
      const line = html.slice(0, match.index).split("\n").length;
      problems.push(
        `${rel}:${line}: ${target.href} -> missing #${target.fragment} on ${relative(
          ROOT,
          target.file,
        )}`,
      );
    }
  }
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem);
  console.error(
    `check:links: ${problems.length} broken link(s) across ${checked} checked.`,
  );
  process.exit(1);
}

console.log(
  `check:links: ok (${checked} links across ${checkedPages} HTML pages)`,
);
