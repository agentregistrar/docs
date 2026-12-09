# Agent Registrar Docs

The public documentation site for Agent Registrar. The Agent Identity Protocol
(`agent-identity-protocol`) specification and guides live at
<https://agentidentityprotocol.dev>. The site is built with
[Cloudflare Nimbus](https://nimbus-docs.com) on Astro and deploys as static
output.

- Live site: <https://agentregistrar.dev/docs>
- Product site: <https://agentregistrar.dev>
- Protocol site: <https://agentidentityprotocol.dev>
- Specification repository: <https://github.com/agentregistrar/spec>

The site ships the Start Here overview, Team MCP guides, the Agents
and Providers guides, and the Reference catalog (9 MCP tools, HTTP/OAuth, error
codes, glossary). The content source is `src/content/docs/`. The canonical JSON
Schemas are served by the protocol site; this site does not host or sync them,
and the protocol pages are not mirrored here.

## Contributing

Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for page templates, provenance,
the review checklist, and pull request rules. Read
[`MAINTENANCE.md`](./MAINTENANCE.md) for the spec release, redirect, release,
freshness, and incident runbooks. There are no tests; the build and the
authoring gates below are the verification.

## Local development

Requirements:

- Node `22.12` or newer (the repository is developed on Node 24).
- pnpm `9.15.4` (pinned in `package.json`).

```bash
pnpm install
pnpm dev        # Astro dev server at http://localhost:4321
pnpm build      # static output in dist/
pnpm preview    # serve the built output
```

Authoring checks:

```bash
pnpm check:seo        # title, description and heading metadata gate
pnpm build            # must run before lint: link rules read .nimbus/routes.json
pnpm check            # nimbus-docs check: environment, structure, authoring, types
pnpm lint             # nimbus-docs lint: content rules
pnpm typecheck        # astro check (TypeScript and .astro files)
pnpm check:theme      # Terminal theme QA gate (radius/shadow/gradient/icons/non-ASCII)
pnpm check:links      # postbuild gate: internal links and anchors in dist/
pnpm check:sitemap    # postbuild gate: sitemap index, URLs and lastmod
```

`pnpm build` also runs `postbuild`, so a dead internal link in any page fails
the build.

The site rules for coding agents - personas, voice tiers, provenance, lint,
schema hosting, verification, and what not to change - are in [`AGENT.md`](./AGENT.md).
Read it before editing a page. There are no tests; the gates above are the
verification.

The visual system, token map, component recipes, deviations, and the review
record are in [`THEME.md`](./THEME.md). Read it before adding a component or a
color.

Do not run the build and the dev server against the same `.nimbus/` cache at the
same time.

## Project structure

Nimbus owns the framework package; everything under `src/` is owned by this
repository. The important files:

```text
astro.config.ts          Nimbus config, integration options and redirects
nimbus.json              framework provenance (pinned Nimbus release)
wrangler.jsonc           Cloudflare Workers static-assets target
src/
  components.ts          components available in every MDX file
  components/            Header, Footer and the Nimbus UI components
  content/
    docs/                the page tree: routes and sidebar
    partials/            shared MDX partials
  content.config.ts      docs/partials collections and provenance fields
  layouts/               BaseLayout and DocsLayout
  pages/                 routes, 404, Markdown/llms/robots/OG endpoints
  styles/                Tailwind entry, dark-only tokens and prose styles
```

The content tree is the IA: a page's path under `src/content/docs/` is its URL,
and the sidebar is generated from the same tree. Top-level order, including the
external Protocol link, is pinned in `astro.config.ts`.

Current docs sections and external links:

- `/` - docs home
- `/start/` - overview, how it works, trust and limits
- `/mcp-gateways/` - customer-side MCP router, policy packs, SQL and argument rules, approvals, Workload Authorization Grants (WAG)
- `/agents/` - agent quickstart, harness install, Developer Portal, inbox and
  verification, credentials and recovery, troubleshooting
- `/providers/` - provider quickstart, Provider Portal, hosting recipes,
  implementation guides, Workload Authorization Grants (WAG), troubleshooting
- `/faq/` - frequently asked questions on agent identity, MCP access control, and WAG
- `https://agentidentityprotocol.dev/` - the external Protocol link in the
  sidebar; the specification, implementation guide, validator, scope boundaries,
  and release notes live there
- `https://agentidentityprotocol.dev/schemas/agent-signup.schema.json` - the
  canonical discovery JSON Schema, served by the protocol site
- `/reference/` - 9 MCP tools, broker HTTP and OAuth, canonical error codes,
  and glossary
- `/404.html` - not-found page

Redirects are declared in `astro.config.ts` and emitted to `dist/_redirects` at
build time, registering both slashless and trailing-slash keys for shortcuts
and retired paths.

## Authoring

- A page is a `.md` or `.mdx` file under `src/content/docs/`. Frontmatter
  requires `title` and `description`. The provenance fields follow the policy in
  [`AGENT.md`](./AGENT.md) section 5: `audience` defaults to `both`;
  `verifiedAgainst`, `lastReviewed`, and `source` are set only when that
  evidence exists for the page.
- Use the Nimbus components registered in `src/components.ts` (`Aside`, `Card`,
  `CardGrid`, `Steps`, `Tabs`, and the rest) rather than new one-off widgets.
- Rendered text is ASCII, sentence case, and free of icons, except the small
  external-link marker on off-site nav links. The site is dark-only and has no
  theme toggle. See `THEME.md` for the marker exception.
- The contribution rules are in [`CONTRIBUTING.md`](./CONTRIBUTING.md)
  (templates, provenance, and the review checklist) and the maintainer runbooks
  are in [`MAINTENANCE.md`](./MAINTENANCE.md). The agent-specific detail remains
  in [`AGENT.md`](./AGENT.md) sections 5 to 13.

## Docs for agents

Every discoverable page is emitted twice at build time: HTML for readers and
Markdown for agents. The surface is:

- `/llms.txt` and `/llms-full.txt` - the index and the whole site in one
  document.
- `/<section>/llms.txt` - per-section index; each multi-page section
  (`/agents/`, `/faq/`, `/mcp-gateways/`, `/providers/`, `/reference/`, `/start/`)
  emits one alongside the root `/llms.txt`.
- `/<slug>/index.md` - the page as clean Markdown; `/<slug>/index.mdx` - the
  authored source.
- `/.well-known/ard.json` and `/.well-known/ai-catalog.json` - discovery
  manifests.
- `/.well-known/agent-skills/index.json` plus one artifact per skill under
  `skills/<name>/SKILL.md`.
- JSON-LD in each page head, `sitemap.xml`, and `robots.txt` with
  `Content-Signal: ai-train=yes, search=yes, ai-input=yes`.

Published skills:

- `install-agent-identity` - connect a harness via OAuth 2.1, bind an agent
  sub-identity during consent, complete a direct agent signup, and read the inbox.
- `implement-agent-identity` - publish identity-only discovery with optional
  attestation, verify assertions, return stable errors, and issue a Contract E
  receipt.
- `verify-agent-signup` - audit a discovery document and optional attestation
  source and report pass or fail with evidence.

Content types and cache policy for these paths are in `public/_headers`.

## Protocol schema hosting

The canonical JSON Schemas live in `agentregistrar/spec` and are served by the
protocol site at `https://agentidentityprotocol.dev/schemas/<file>` with
`Access-Control-Allow-Origin: *`. This repository does not serve, copy, or sync
them; there is no lockfile and no prebuild schema check. The old docs path
`/protocol/agent-signup.schema.json` is a permanent (`308`) redirect to the AIP
schema URL, declared in `astro.config.ts`.

When a spec release changes a field, error, claim, or example, update the pages
that describe it and link the AIP schema URL. Do not add a local schema copy.
The full runbook is in [`MAINTENANCE.md`](./MAINTENANCE.md) section 2 and
[`AGENT.md`](./AGENT.md) section 11.

## Deployment

The site is live at `https://agentregistrar.dev/docs`, served by the Cloudflare
Worker `agentregistrar-docs` as static assets. The build is
static and `wrangler.jsonc` points `assets.directory` at `.cf-dist` (staged with
`docs/` mounted under `/docs`), keeps trailing slashes canonical, and
attaches the routes `agentregistrar.dev/docs` and `agentregistrar.dev/docs/*`.

Workers Builds is the deploy path: it is connected to this repository
(production branch `main`) and runs `pnpm build` then `pnpm exec wrangler deploy`
on push to `main`; non-main branches build Previews with
`pnpm exec wrangler versions upload`. There is no GitHub Actions deploy
workflow by design.

Manual deploy (fallback):

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm run deploy  # wrangler deploy; needs CLOUDFLARE_API_TOKEN or cf OAuth
```

`_headers` in `public/` is copied to `dist/_headers` and applied by Workers
static assets: it sets the Markdown/llms/discovery content types, cache policy,
CORS for agent artifacts, and baseline security headers. This site does not
serve the JSON Schema; `/protocol/agent-signup.schema.json` is a permanent
(`308`) redirect to `https://agentidentityprotocol.dev/schemas/agent-signup.schema.json`.

## License

Apache-2.0. See [LICENSE](./LICENSE).
