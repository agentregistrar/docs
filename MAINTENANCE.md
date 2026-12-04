# Maintaining the Agent Registrar docs

This is the runbook for keeping <https://agentregistrar.dev/docs> true after a
change. It covers spec releases, broker and portal changes, harness updates,
renames and redirects, freshness audits, incidents, rollback, and theme changes.

Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the page rules and the review
checklist, [`AGENT.md`](./AGENT.md) for the operating details and the audit
recipe, and [`THEME.md`](./THEME.md) for the visual system. This file does not
repeat them.

- **Site:** Cloudflare Worker `agentregistrar-docs`, static assets from
  `agentregistrar/docs` `main`. Workers Builds deploys on push; the manual
  fallback is `pnpm run deploy`.
- **Security contact:** `privacy@agentregistrar.dev`.
- **Operator runbooks:** deployment, DNS, and rollback detail live in the
  operator's private deployment runbook. Do not copy private hostnames or
  account ids into a public page.

## 1. Before any maintenance change

1. Name the source you are changing against: a spec tag, a broker commit, a
   Nimbus release, or a dated live check.
2. Make the smallest change that removes the drift. Do not rewrite historical
   records or unrelated pages.
3. Run the checks in section 11 before you open the pull request.
4. Record the evidence in the pull request: the command, the result, the date,
   and the version or commit. "Updated docs" is not evidence.

## 2. Runbook A - spec release docs update

The protocol owns its JSON Schema. `agentregistrar/spec` is the source and
<https://agentidentityprotocol.dev> serves every schema at
`https://agentidentityprotocol.dev/schemas/<file>` with
`Access-Control-Allow-Origin: *`. This repository no longer serves, copies,
syncs, or locks the schema; there is no schema asset and no sync script. The old
docs path `/protocol/agent-signup.schema.json` is a permanent (`308`) redirect
to the AIP URL, declared in `astro.config.ts`.

Use this runbook for a new `agentregistrar/spec` release:

1. Read the release notes and the diff against the previous tag. List the
   changes that affect the docs: fields, errors, claims, examples, and links.
2. Update the docs pages where those details changed. Link the AIP schema URL;
   do not add a local schema copy.
3. Update current-version strings and the versioned AIP spec links.
4. Update `verifiedAgainst` and `lastReviewed` on the pages a human re-checked.
   Do not invent a date.
5. Run the full gate set in section 11 and confirm the redirect still resolves
   to the AIP schema URL.
6. Open one pull request with the docs changes. It carries no schema or lock
   file.

## 3. Runbook B - MCP tool or portal behavior change

1. Identify the changed tool, flow, or page in the code change.
2. Update the matching reference, quickstart, or portal page in the same change
   set. Do not duplicate the tool schema; link the reference page.
3. Re-run the example against the live service and record the result.
4. Bump `verifiedAgainst` to the broker release/commit and date, and
   `lastReviewed` when a human has reviewed it.
5. Recapture any screenshot that no longer matches the UI.
6. Add a changelog note when the behavior a reader sees has changed.
7. If the change alters an error code, update the reference table and the
   error-recovery explanation together.

## 4. Runbook C - page rename, move, or removal

Every rename ships a redirect. A previously public URL must never 404.

1. Move the file and add a permanent redirect in `astro.config.ts`. Point an
   internal destination at a route in the same build; an external destination
   must be an absolute URL.
2. Update internal links, the section landing page, and any agent skill that
   names the old path. `nimbus/redirected-link` must stay at zero errors.
3. Build, then verify both URL shapes return one permanent (`308`) hop:
   `curl -sI http://127.0.0.1:8787/old-path` and
   `curl -sI http://127.0.0.1:8787/old-path/`. Register both the slashless and
   the trailing-slash key in `astro.config.ts`: Workers static assets matches
   `_redirects` entries exactly, and without the trailing-slash entry the
   built `/old-path/index.html` meta-refresh page is served with a `200`
   instead of the redirect.
4. Remove a page only when nothing public depends on it. If the spec or registry
   links it, update those links first.
5. Deprecate rather than delete when the content is still true: add a banner,
   point to the replacement, and keep the redirect until the next major review.
6. Record the old path, the new path, and the redirect status in the pull
   request.

## 5. Runbook D - harness or client update

1. Re-check the client version, transport, configuration, and auth flow.
2. Update the install page, its tier, and its date. Record the evidence.
3. If a tier 1 flow breaks, demote it and state the regression. Never leave the
   old claim in place.
4. Update the support matrix and any page that cites the tier.
5. Re-verify the affected quickstart step and the OAuth troubleshooting page.

Tiers are defined in `AGENT.md`: 1 is a recorded end-to-end transcript, 2 is
configuration verified, 3 is generic protocol instructions. "Supported" without
a tier and a date is a docs bug.

## 6. Runbook E - freshness audit

Run quarterly and before a launch or a large content change. Record the date and
the findings in the pull request or the audit record.

- Every behavior page has a `verifiedAgainst` that matches the current broker,
  spec tag, or Nimbus version.
- Every reviewed page has a `lastReviewed` inside the policy window. The
  window is 180 days: a page whose `lastReviewed` is older than 180 days is
  flagged in the audit and either re-reviewed or marked stale.
- Harness versions and tiers are current.
- Screenshots match the live UI.
- Internal links and redirects resolve; `pnpm check:links` and
  `nimbus-docs lint` report zero errors.
- `pnpm check:seo` reports zero errors: no duplicate or overlong titles or
  descriptions, no body H1 on a hand-authored page, and no skipped heading
  level.
- `pnpm check:sitemap` reports zero errors: the index and child maps exist,
  every URL maps to a built page, every URL has a valid `lastmod`, and
  `robots.txt` names the index.
- The agent surface still serves: `/llms.txt`, `/llms-full.txt`,
  `/<slug>/index.md`, the discovery files, the skills index, and `robots.txt`,
  with the expected content types.
- The fixture and validator commands on provider pages still run.

## 7. Runbook F - security or incident update

This is a fast path. Do not wait for the quarterly audit.

1. Correct the affected page immediately. Add a `banner` when the information is
   incomplete or changing.
2. Do not publish exploit details, live credentials, JWTs, or real user data.
3. Link the security contact (`privacy@agentregistrar.dev`) and record what
   changed and when.
4. Re-run the affected examples and the link checks.
5. If the incident invalidates a claim, remove the claim or state the new limit.
   Do not leave a stale reassurance.
6. Tell the operator before the page goes live when the incident is active.

## 8. Runbook G - rollback

- **Site deploy:** promote the previous Worker version in the Cloudflare
  dashboard, or redeploy the previous `dist/`. Workers Builds deploys `main`, so
  a bad merge is reverted on `main` first.
- **Content:** revert the pull request. Keep the redirects; removing a redirect
  turns an old URL into a 404.
- **DNS or custom domain:** do not change DNS from a content pull request. The
  operator runbook owns domain detach and reattach order.

## 9. Dry run the contribution workflow

Do this on a scratch branch before declaring a contribution guide change done.

1. Add a small real page from the template in `CONTRIBUTING.md`.
2. Review it against the source, set `lastReviewed`, and record the reviewer
   and date in the pull request.
3. Run the checks in section 11 and review the page against the checklist.
4. Rename the page, add a permanent redirect in `astro.config.ts` (both the
   slashless and the trailing-slash key), build, and `curl` both URL shapes to
   confirm one permanent hop.
5. Revert the rename, or keep it if it is real. Confirm no link is broken.
6. Keep the page only if it is useful. Otherwise remove it and record that the
   workflow was exercised. Record the result in the change record, not on a
   public page.

## 10. Runbook H - brand or theme change

1. Change the token or brand value in the canonical visual-identity source
   first, then apply it in `src/styles/globals.css` and the affected components.
   Do not add a docs-only color, font, or component style.
2. Update `THEME.md` and the asset provenance, OG, and favicon files.
3. Review side by side against <https://agentregistrar.dev> and record the
   evidence.
4. Run `pnpm check:theme`, the contrast and breakpoint checks, and the gates in
   section 11; update `lastReviewed`.
5. When the public site changes first, update the docs in the same window so the
   surfaces do not drift. Theme rules are owned by `THEME.md`; do not duplicate
   them in content pages.

## 11. Gate set

Run in this order before handing work back. Lint needs a prior build.

```bash
pnpm install --frozen-lockfile
pnpm check:seo
pnpm build
pnpm check
pnpm lint
pnpm typecheck
pnpm check:theme
pnpm check:links
pnpm check:sitemap
git diff --check
```

All must pass. Warnings are reviewed and explained in the pull request; they are
not ignored and not silenced by disabling a rule. There are no tests. Manual
verification plus this gate set is the contract.

Response headers and content types are verified with `wrangler dev`, not
`pnpm preview`; see `AGENT.md` section 12.

## 12. Release checklist

- [ ] Docs pages and cross-links match the new contract.
- [ ] Any current-version strings and AIP spec links are current.
- [ ] The gate set in section 11 passes.
- [ ] Renames have redirects and both URL shapes return one permanent hop.
- [ ] The pull request records the evidence, reviewer, and date.
- [ ] The live site was checked after deploy: the changed page, its section
  `/llms.txt`, `/<slug>/index.md`, and the schema redirect.
- [ ] Any deferred page or check has an owner and a reason.
