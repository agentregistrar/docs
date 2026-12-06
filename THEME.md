# Docs Theme - Obsidian

- **Status:** applied (2026-12-06). Cross-estate Obsidian redesign.
- **Canonical source of truth:** `agentregistrar/packages/design-system/tokens.css`
  (mirrored locally in `src/styles/obsidian-tokens.css` and bridged to Tailwind v4
  and Nimbus `--nb-*` variables in `src/styles/globals.css`).
- **Scope:** visual identity, layout shell, navigation chrome, and Nimbus UI
  components across `agentregistrar.dev/docs`.

Do not invent ad-hoc tokens, radii, colors, or eyebrows here without updating
the shared Obsidian design system upstream first.

---

## 1. Token map

All values mirror `agentregistrar/packages/design-system/tokens.css` verbatim.

| Token | Value | Docs usage |
| :--- | :--- | :--- |
| `--well` | `#050607` | code block body, inline code, form inputs, file tree |
| `--bg` | `#090a0c` | page canvas, sidebar, footer |
| `--bar` | `#0c0e11` | sticky 56px top navigation bar, drawer header, search footer |
| `--surface` | `#0e1013` | cards, code headers, table headers, search panel, active nav fills |
| `--surface-2` | `#13161b` | hover surfaces, highlighted search options, highlighted code lines |
| `--line` | `rgba(255, 255, 255, 0.095)` | structural hairlines, dividers, table rules, default borders |
| `--line-strong` | `rgba(255, 255, 255, 0.19)` | interactive boundaries, inputs, hover borders, dialog frames |
| `--top-edge` | `rgba(255, 255, 255, 0.05)` | subtle `inset 0 1px 0` top-edge sheen on recessed code frames |
| `--fg` | `#dfe4ea` | body prose, standard controls |
| `--fg-strong` | `#f4f6f8` | headings, wordmark, active nav, primary button fill |
| `--muted` | `#a0aab6` | secondary prose, inactive nav, descriptions, table headers |
| `--faint` | `#7e8896` | breadcrumbs, metadata, timestamps, comments (AA-verified) |
| `--accent` | `#3ee082` | links, active carets (`>`), focus rings, wordmark `_`, Portal CTA |
| `--accent-soft` | `rgba(62, 224, 130, 0.10)` | tip/success callout fills, diff additions, copied micro-button |
| `--accent-border` | `rgba(62, 224, 130, 0.28)` | tip/success perimeter borders and badges |
| `--warn` | `#e0a94c` | caution labels and status squares |
| `--warn-soft` | `rgba(224, 169, 76, 0.10)` | caution callout/banner fills |
| `--warn-border` | `rgba(224, 169, 76, 0.28)` | caution perimeter borders and badges |
| `--danger` | `#e56464` | error labels, diff removals, destructive actions |
| `--danger-soft` | `rgba(229, 100, 100, 0.10)` | danger callout/banner fills |
| `--danger-border` | `rgba(229, 100, 100, 0.28)` | danger perimeter borders and badges |

Legacy Deliverable 8 hexes (`#0a0a0a`, `#111111`, `#242424`, `#3fb950`, `#555555`,
etc.) and low-contrast `#555e69` are rejected by `pnpm check:theme`.

---

## 2. Typography and Voice

- **Family:** `Geist Mono` (`@fontsource/geist-mono`, weights 400/500/600) with
  `IBM Plex Mono` (`@fontsource/ibm-plex-mono`) fallback. Monospace globally;
  `font-variant-numeric: tabular-nums` is enabled across the document and controls.
- **Scale:** `text-xs` 11/16, `text-sm` 12/18, `text-base` 13/20 (UI default),
  `text-md` 14/23 (reading prose), `text-lg` 16/24, `text-xl` 20/28,
  `text-2xl` 26/32 (`h1`), `text-3xl` 34/40.
- **Zero eyebrows:** Never use tiny uppercase kickers (`uppercase tracking-wider`)
  above headings, cards, callouts, TOCs, footers, or 404 pages. Use sentence-case
  headings, weight contrast, and hairline rules.
- **ASCII only:** Rendered text uses ASCII (`-`, `->`, `<-`, `...`, `|`, `+`/`-`,
  `#`, straight quotes). No smart quotes, em dashes, emoji, or icon fonts.

---

## 3. Geometry, Motion, and Craft Rules

- **Dark only:** `color-scheme: dark` on `:root`; no theme toggle, no light mode,
  no `dark:` variants.
- **Radius:** `2px` (`--radius: 2px` / `rounded-[2px]`) on outer frames, buttons,
  inputs, cards, callouts, badges, and dialogs. `0px` on internal hairlines, table
  rows, and `6px x 6px` `.sq` status squares.
- **Zero `border-l-2` stripes:** Never use thick left accent stripes on sidebar
  rows, TOC links, search results, blockquotes, banners, or asides. Use full `1px`
  perimeter hairlines, semantic `-soft` fills, or `>` accent carets.
- **Overflow-safe controls:** Buttons and badges use `min-h-*` with vertical
  padding and `leading-tight` (never rigid fixed heights that clip wrapped labels).
- **Custom select chevrons:** Native `<select>` elements (`MobileTOC`,
  `PromptPersonalizer`) use `appearance-none pr-8` with a centered `12px` SVG
  chevron so OS dropdown arrows never collide with text.
- **Motion:** `140ms cubic-bezier(0.2, 0, 0, 1)` (`--t`) for color, border,
  background, and drawer transitions, honoring `prefers-reduced-motion`.

---

## 4. Coordinated Chrome and Layout

### Top Navigation (`Header.astro`)

- Sticky `56px` (`h-14`), `bg-bar`, `border-b border-line`, outer container
  `max-w-[1440px] mx-auto px-6 lg:px-8`.
- Left lockup: `agentregistrar_` (`https://agentregistrar.dev/`) + quiet `/ docs`
  (`/docs/`).
- Primary navigation (Sentence case, `13px`): `Start`, `Team MCP`, `Agents`,
  `Providers`, `Reference`, `Protocol ->`.
- Right actions: `Search` (`Ctrl K`), `GitHub` (`sm+`), `Portal` (accent primary
  button -> `https://agentregistrar.dev/dashboard`).
- Mobile (`< lg`): `Menu` trigger opens a slide-over drawer containing `Portal`,
  `Home`, `GitHub`, and the full documentation navigation tree.

### Full-Width 3-Column Docs Shell (`DocsLayout.astro`)

- Outer shell: `max-w-[1440px] mx-auto px-6 lg:px-8`.
- Left sidebar (`16rem`, sticky `top-14`): `Start` and `Team MCP` open by default;
  `Agents`, `Providers`, `Demo network`, `Reference`, and `FAQ` default to
  collapsed and expand automatically when viewing a page inside that group.
- Center article column: `50rem` (`--width-docs-article`) generous reading measure
  for CLI output, JSON payloads, and SQL policy tables.
- Right TOC (`13rem`, sticky `top-14`, `xl+`): sentence-case `On this page`
  heading and `>` caret active state; `< xl` uses `MobileTOC`.

### Synchronized Footer (`Footer.astro`)

- Full-width `max-w-[1440px] mx-auto px-6 lg:px-8`, 4-column manifest identical
  to `agentregistrar.dev` (`Product`, `Developers`, `Company`, `Legal`) with
  sentence-case headings and zero uppercase eyebrows.

---

## 5. Verification

Run the QA gate after any styling or chrome change:

```bash
pnpm check:theme
```

Full docs verification suite:

```bash
pnpm check:theme && pnpm check:seo && pnpm check && pnpm lint && pnpm typecheck && pnpm build
```
