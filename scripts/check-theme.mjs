#!/usr/bin/env node
/**
 * Obsidian theme QA gate (manual; no test framework).
 *
 * Scans src/ and public/ for legacy D8 values, off-token colors, banned
 * eyebrows, border-l-2 stripes, oversized radii, drop shadows, light-theme
 * branches, icon libraries, and non-ASCII rendered text.
 *
 * Run with:
 *   pnpm check:theme
 *
 * Exit code 0 = clean, 1 = violations. This is a review gate, not a test.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SCAN_ROOTS = ["src", "public"];
const TEXT_EXT = new Set([
  ".astro",
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".css",
  ".md",
  ".mdx",
  ".json",
  ".webmanifest",
  ".svg",
  ".txt",
  ".html",
]);
const UI_CODE_EXT = new Set([
  ".astro",
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".css",
  ".html",
  ".svg",
]);

// Canonical Obsidian palette (mirrored from agentregistrar/packages/design-system/tokens.css).
const TOKEN_HEX = new Set([
  "050607", // --well
  "090a0c", // --bg
  "0c0e11", // --bar
  "0e1013", // --surface
  "13161b", // --surface-2
  "dfe4ea", // --fg
  "f4f6f8", // --fg-strong
  "a0aab6", // --muted
  "7e8896", // --faint (AA-verified; never #555e69)
  "3ee082", // --accent
  "e0a94c", // --warn
  "e56464", // --danger
]);

// Canonical Obsidian translucent hairlines, semantic soft/border fills, and dialog backdrop.
const ALLOWED_RGBA = new Set([
  "rgba(255,255,255,0.095)",
  "rgba(255,255,255,0.19)",
  "rgba(255,255,255,0.05)",
  "rgba(62,224,130,0.10)",
  "rgba(62,224,130,0.09)",
  "rgba(62,224,130,0.28)",
  "rgba(224,169,76,0.10)",
  "rgba(224,169,76,0.09)",
  "rgba(224,169,76,0.28)",
  "rgba(229,100,100,0.10)",
  "rgba(229,100,100,0.28)",
  "rgba(229,100,100,0.30)",
  "rgba(5,6,7,0.82)",
]);

const normalizeRgba = (raw) => raw.replace(/\s+/g, "").toLowerCase();

const RULES = [
  {
    id: "radius",
    re: /\brounded(?:-[a-z0-9[\]/.%]+)?(?![\w-])|border-radius\s*:[^;\n}]+|--radius(?:-[a-z0-9*-]+)?\s*:[^;\n}]+/g,
    message: "Obsidian allows only 2px outer radius or 0px internal corners",
    allow: (_line, match) => {
      const m = match.trim();
      if (m === "rounded-[2px]" || m === "rounded-obsidian" || m === "rounded-none") {
        return true;
      }
      if (/^border-radius\s*:\s*(?:0|2px|var\(--radius\))$/.test(m)) {
        return true;
      }
      if (/^--radius-\*\s*:\s*initial$/.test(m)) return true;
      if (/^--radius(?:-obsidian)?\s*:\s*2px$/.test(m)) return true;
      return false;
    },
  },
  {
    id: "shadow",
    re: /\bshadow(?:-[a-z0-9[\]/.%]+)?(?![\w-])|box-shadow\s*:[^;\n}]+|drop-shadow\s*\(|text-shadow\s*:/g,
    message: "drop shadows are forbidden (only inset top-edge sheen is allowed)",
    allow: (line, match) =>
      /--shadow-\*:\s*initial/.test(line) ||
      /^box-shadow\s*:\s*inset\s+0\s+1px\s+0\s+var\(--top-edge\)$/.test(match.trim()),
  },
  {
    id: "left-stripe",
    re: /\bborder-l-2\b|border-left\s*:\s*2px/g,
    message: "border-l-2 left accent stripes are forbidden (use perimeter hairlines or > carets)",
    codeOnly: true,
  },
  {
    id: "eyebrow",
    re: /\buppercase\b|\btracking-wider\b|text-transform\s*:\s*uppercase|>\s*for humans\s*</gi,
    message: "uppercase eyebrows and kickers are forbidden (use sentence case)",
    codeOnly: true,
  },
  {
    id: "gradient",
    re: /gradient\s*\(|\bbg-(?:gradient|linear|radial|conic)(?:-[a-z0-9[\]/.%-]+)?|\b(?:from|via|to)-(?:transparent|current|black|white|\[[^\]]+\]|(?:background|surface|surface-2|bar|well|hover|line|line-strong|foreground|foreground-strong|muted|faint|ghost|accent|warn|danger)(?:\/\d{1,3})?|[a-z]+-\d{2,3})(?![\w-])/gi,
    message: "gradients and gradient-stop utilities are forbidden",
  },
  {
    id: "blur",
    re: /\b(?:backdrop-)?blur(?:-[a-z0-9[\]/.%]+)?(?![\w-])|blur\(\s*\d|backdrop-filter/g,
    message: "blur/backdrop-filter is forbidden",
    allow: (line) => /\.blur\(\)/.test(line),
  },
  {
    id: "translucency",
    re: /\b(?:bg|border|text|ring|divide|outline|fill|stroke|from|via|to|shadow|caret|decoration|placeholder)-[a-z0-9-]+(?:\/\[[^\]]+\]|\/\d{1,3})(?![\w-])|\brgba?\([^)]*\)|\bhsla?\([^)]*\)/gi,
    message: "off-token translucent color (use Obsidian hairline or semantic -soft/-border tokens)",
    allow: (_line, match) => {
      if (/^rgba\(/i.test(match)) {
        return ALLOWED_RGBA.has(normalizeRgba(match));
      }
      return false;
    },
  },
  {
    id: "motion",
    re: /\banimate-(?!none\b)[a-z0-9[\]-]+/g,
    message: "ambient animation utilities are forbidden (use 140ms state transitions)",
  },
  {
    id: "light-theme",
    re: /prefers-color-scheme|theme-toggle|ThemeToggle|data-mode|color-scheme:\s*light|\bdark:/g,
    message: "dark only: no light branch, theme toggle or dark: variant",
  },
  {
    id: "icons",
    re: /lucide|@iconify|astro-icon|\bIcon\.astro\b|\bph:[a-z0-9-]+/g,
    message: "no icon libraries or icon components",
  },
  {
    id: "off-palette",
    re: /\b(?:bg|text|border|ring|outline|from|to|via)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg-white|text-black)\b/g,
    message: "off-token color utility (Obsidian palette only)",
  },
  {
    id: "second-family",
    re: /\bfont-(?:sans|serif)\b/g,
    message: "Geist Mono / IBM Plex Mono only (font-sans is an alias, not a style)",
    allow: (line) => /--font-sans/.test(line) || /--nb-font-sans/.test(line),
  },
  {
    id: "italics",
    re: /\bitalic\b|font-style:\s*italic/g,
    message: "no italics",
  },
  {
    id: "non-ascii",
    re: /[^\x09\x0A\x0D\x20-\x7E]/g,
    message: "rendered text and source must be ASCII",
  },
  {
    id: "off-token-hex",
    re: /#[0-9a-fA-F]{3,8}\b/g,
    message: "hex value is not in the Obsidian token table (legacy D8 hexes are banned)",
    allow: (_line, match) => {
      const hex = match.slice(1).toLowerCase();
      if (TOKEN_HEX.has(hex)) return true;
      if (hex.length === 3) {
        const full = hex.split("").map((c) => c + c).join("");
        return TOKEN_HEX.has(full);
      }
      return false;
    },
  },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, out);
    else if (TEXT_EXT.has(extname(name))) out.push(path);
  }
  return out;
}

/**
 * Blank out block comments and whole-line `//` comments before matching.
 * Comments document rules ("zero border-l-2"), so matching raw text would
 * flag documentation instead of code. Line numbers are preserved.
 */
function maskComments(lines) {
  let inBlock = false;
  let inHtml = false;
  return lines.map((line) => {
    let out = "";
    for (let i = 0; i < line.length; i += 1) {
      if (!inBlock && !inHtml && line.startsWith("/*", i)) {
        inBlock = true;
        i += 1;
        continue;
      }
      if (inBlock && line.startsWith("*/", i)) {
        inBlock = false;
        i += 1;
        continue;
      }
      if (!inBlock && !inHtml && line.startsWith("<!--", i)) {
        inHtml = true;
        i += 3;
        continue;
      }
      if (inHtml && line.startsWith("-->", i)) {
        inHtml = false;
        i += 2;
        continue;
      }
      if (!inBlock && !inHtml) out += line[i];
    }
    return out.trimStart().startsWith("//") ? "" : out;
  });
}

const violations = [];

for (const scanRoot of SCAN_ROOTS) {
  const abs = join(ROOT, scanRoot);
  for (const file of walk(abs)) {
    const ext = extname(file);
    const isCode = UI_CODE_EXT.has(ext);
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
    const generatedPage = /^generated:\s*true\s*$/m.test(frontmatter);
    const masked = maskComments(lines);
    for (const [index, line] of lines.entries()) {
      const target = masked[index];
      for (const rule of RULES) {
        if (generatedPage && rule.id === "non-ascii") continue;
        if (rule.codeOnly && !isCode) continue;
        rule.re.lastIndex = 0;
        for (const match of target.matchAll(rule.re)) {
          if (rule.allow?.(line, match[0])) continue;
          violations.push({
            file: relative(ROOT, file),
            line: index + 1,
            rule: rule.id,
            message: rule.message,
            value: match[0],
          });
        }
      }
    }
  }
}

if (violations.length > 0) {
  for (const v of violations) {
    console.error(`${v.file}:${v.line}: [${v.rule}] ${v.value} - ${v.message}`);
  }
  console.error(`\n${violations.length} theme violation(s).`);
  process.exit(1);
}

console.log("theme qa: clean - Obsidian palette, 2px geometry, zero border-l-2,");
console.log("zero eyebrows, dark-only, and ASCII-only across src/ and public/.");
