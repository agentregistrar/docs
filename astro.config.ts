import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import nimbus, {
  defineConfig as defineNimbusConfig,
} from "@cloudflare/nimbus-docs";
import { tableScroll } from "@cloudflare/nimbus-docs/markdown";
import { terminalShikiTheme } from "./src/styles/shiki-terminal";

const nimbusConfig = defineNimbusConfig({
  site: "https://agentregistrar.dev",
  title: "Agent Registrar Docs",
  description:
    "Documentation for Agent Registrar, the hosted inbound agent federation and MCP authorization control plane for B2B SaaS and remote MCP server providers.",
  locale: "en",
  github: "https://github.com/agentregistrar/docs",
  editPattern: "https://github.com/agentregistrar/docs/edit/main/{path}",
  socialImage: "/og/docs-default.png",
  socialImageAlt: "agentregistrar_ docs - Inbound agent federation and MCP auth control plane.",
  head: [
    { tag: "link", attrs: { rel: "apple-touch-icon", href: "/docs/apple-touch-icon.png" } },
    { tag: "link", attrs: { rel: "manifest", href: "/docs/site.webmanifest" } },
    // Ahrefs Site Analytics. The key is public: it ships in the page HTML.
    {
      tag: "script",
      attrs: {
        src: "https://analytics.ahrefs.com/analytics.js",
        "data-key": "F7LIwjfeuMkxUyAWl+3QQQ",
        async: "true",
      },
    },
  ],
  features: {
    sidebar: true,
    tableOfContents: true,
  },
  sidebar: {
    indexDisplay: "header-link",
    overviewLabel: true,
    // The content tree is the sidebar. Manual groups fix the top-level order.
    items: [
      { label: "Home", link: "/" },
      {
        label: "Start",
        autogenerate: { directory: "start" },
        collapsed: false,
      },
      {
        label: "Guides",
        autogenerate: { directory: "guides" },
        collapsed: false,
      },
      {
        label: "Reference",
        autogenerate: { directory: "reference" },
        collapsed: true,
      },
      {
        label: "FAQ",
        autogenerate: { directory: "faq" },
        collapsed: true,
      },
    ],
  },
  search: {},
});

/**
 * Helper to register both slashless and trailing-slash permanent (308)
 * redirects. Internal destinations must be a route in this build; external
 * destinations must be absolute URLs.
 */
function permanentRedirectPairs(
  map: Record<string, string>,
): Record<string, { status: 308; destination: string }> {
  const entries: Record<string, { status: 308; destination: string }> = {};
  for (const [source, destination] of Object.entries(map)) {
    const clean = source.replace(/\/+$/, "");
    entries[clean] = { status: 308, destination };
    entries[`${clean}/`] = { status: 308, destination };
  }
  return entries;
}

export default defineConfig({
  base: "/docs",
  output: "static",
  // The Terminal voice is ASCII-only; keep straight quotes in rendered text.
  // One neutral syntax theme: Obsidian tokens only, no rainbow highlighting.
  markdown: {
    smartypants: false,
    shikiConfig: { theme: terminalShikiTheme },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },
  integrations: [
    nimbus(nimbusConfig, {
      icons: false,
      validateMdx: true,
      // Authoring lint rules. Errors block merge, warnings are reviewed in the PR.
      rules: {
        // Structural: a page that fails these is broken for a reader.
        "nimbus/frontmatter-shape": "error",
        "nimbus/description-required": "error",
        "nimbus/single-h1": "error",
        "nimbus/heading-hierarchy": "error",
        "nimbus/duplicate-heading-text": "error",
        "nimbus/code-block-lang": "error",
        // Links: these read `.nimbus/routes.json`, so run the build first.
        "nimbus/internal-link": "error",
        "nimbus/redirected-link": "error",
        "nimbus/image-ref": "error",
        // Advisory: readable prose, not correctness.
        "nimbus/bare-url": "warn",
        "nimbus/no-self-host-url": "warn",
        "nimbus/code-block-prompt-prefix": "warn",
        "nimbus/heading-punctuation": "warn",
        "nimbus/emphasis-style": "warn",
        "nimbus/list-marker-style": "warn",
      },
      collections: {
        // Partials are fragments: no H1, no description of their own.
        partials: {
          rules: {
            "nimbus/single-h1": "off",
            "nimbus/description-required": "off",
            "nimbus/heading-hierarchy": "off",
          },
        },
      },
      markdown: {
        hastPlugins: [tableScroll()],
        features: { headingAttributes: true },
      },
    }),
  ],
  // Permanent (308) single-hop redirects. Both slashless and trailing-slash
  // forms are registered so Workers static assets match `_redirects` directly.
  // Internal destinations must exist in this build; external destinations must
  // be absolute URLs (never chain redirects or 404).
  redirects: permanentRedirectPairs({
    // Top-level shortcuts.
    "/docs": "/",
    "/spec": "/reference/oauth-and-federation/",
    "/specification": "/reference/oauth-and-federation/",
    "/protocol/agent-signup": "/guides/inbound-federation/",
    "/implement": "/start/quickstart/",
    "/quickstart": "/start/quickstart/",
    "/mcp": "/guides/human-mcp-oauth/",
    "/registry": "/guides/",
    "/checker": "/guides/sandbox-testing/",

    // Retired Protocol section.
    "/protocol": "/reference/oauth-and-federation/",
    "/protocol/specification": "/reference/oauth-and-federation/",
    "/protocol/scope-boundaries": "/start/trust-and-limits/",
    "/protocol/implementation-guide": "/start/quickstart/",
    "/protocol/validator": "/guides/sandbox-testing/",
    "/protocol/changelog": "/reference/",
    "/protocol/discovery-fields": "/reference/oauth-and-federation/",
    "/protocol/assertion-claims": "/reference/token-contract/",
    "/protocol/receipt-and-context": "/reference/token-contract/",
    "/protocol/security": "/start/trust-and-limits/",
    "/protocol/conformance": "/guides/sandbox-testing/",
    "/protocol/versioning": "/reference/",
    "/protocol/agent-signup.schema.json": "/reference/oauth-and-federation/",

    // Former /agent-identity/v1/ protocol paths.
    "/agent-identity/v1": "/reference/oauth-and-federation/",
    "/agent-identity/v1/agent-signup": "/guides/inbound-federation/",
    "/agent-identity/v1/specification": "/reference/oauth-and-federation/",
    "/agent-identity/v1/scope-boundaries": "/start/trust-and-limits/",
    "/agent-identity/v1/implementation-guide": "/start/quickstart/",
    "/agent-identity/v1/validator": "/guides/sandbox-testing/",
    "/agent-identity/v1/discovery-fields": "/reference/oauth-and-federation/",
    "/agent-identity/v1/assertion-claims": "/reference/token-contract/",
    "/agent-identity/v1/receipt-and-context": "/reference/token-contract/",
    "/agent-identity/v1/security": "/start/trust-and-limits/",
    "/agent-identity/v1/conformance": "/guides/sandbox-testing/",
    "/agent-identity/v1/versioning": "/reference/",
    "/agent-identity/v1/changelog": "/reference/",

    // Consolidated Start pages.
    "/start/concepts": "/reference/glossary/",
    "/start/quickstart-agent": "/start/quickstart/",
    "/start/quickstart-provider": "/start/quickstart/",

    // Retired Agents section (v3 consumer flow).
    "/agents": "/start/quickstart/",
    "/agents/quickstart": "/start/quickstart/",
    "/agents/portal": "/guides/dashboard/",
    "/agents/inbox": "/start/what-is-agent-registrar/",
    "/agents/inbox-and-verification": "/start/what-is-agent-registrar/",
    "/agents/external-signups-and-bridge": "/guides/inbound-federation/",
    "/agents/credentials-and-recovery": "/start/trust-and-limits/",
    "/agents/features-and-limits": "/start/trust-and-limits/",
    "/agents/troubleshooting": "/guides/troubleshooting/",
    "/agents/first-signup": "/start/quickstart/",
    "/agents/identity-lifecycle": "/guides/dashboard/",
    "/agents/terms-and-ledger": "/guides/dashboard/",
    "/agents/install": "/start/quickstart/",
    "/agents/install/antigravity": "/start/quickstart/",
    "/agents/install/claude-code": "/start/quickstart/",
    "/agents/install/claude-desktop": "/start/quickstart/",
    "/agents/install/codex-cli": "/start/quickstart/",
    "/agents/install/cursor": "/start/quickstart/",
    "/agents/install/gemini-cli": "/start/quickstart/",
    "/agents/install/generic-mcp": "/start/quickstart/",
    "/agents/install/opencode": "/start/quickstart/",
    "/agents/install/vscode": "/start/quickstart/",
    "/agents/install/oauth-troubleshooting": "/guides/troubleshooting/",

    // Retired Team MCP section (moved to Bailiff / archived v3.1).
    "/mcp-gateways": "/start/what-is-agent-registrar/",
    "/mcp-gateways/quickstart": "/start/quickstart/",
    "/mcp-gateways/cli-and-sidecar": "/start/what-is-agent-registrar/",
    "/mcp-gateways/policy-packs-and-local-mode": "/start/what-is-agent-registrar/",
    "/mcp-gateways/sql-and-argument-policies": "/start/what-is-agent-registrar/",
    "/mcp-gateways/approvals-and-audit": "/guides/audit-log/",
    "/mcp-gateways/organizations-and-agents": "/guides/dashboard/",
    "/mcp-gateways/gateway-integrations": "/start/what-is-agent-registrar/",
    "/mcp-gateways/workload-authorization-grant": "/guides/inbound-federation/",

    // Retired /portal/* section.
    "/portal": "/guides/dashboard/",
    "/portal/sign-in-and-verification": "/guides/dashboard/",
    "/portal/master-agreement": "/start/trust-and-limits/",
    "/portal/dashboard": "/guides/dashboard/",
    "/portal/agent-detail": "/guides/dashboard/",
    "/portal/ledger": "/guides/audit-log/",
    "/portal/kill-switch-and-revocation": "/guides/revocation-and-caep/",
    "/portal/inbox": "/start/what-is-agent-registrar/",
    "/portal/abuse-reports": "/guides/dashboard/",

    // Providers section moved to /guides/ and /start/.
    "/providers": "/guides/",
    "/providers/quickstart": "/start/quickstart/",
    "/providers/wag": "/guides/wag-sdk/",
    "/providers/portal": "/guides/dashboard/",
    "/providers/auth-md": "/guides/auth-md/",
    "/providers/events-and-audit": "/guides/audit-log/",
    "/providers/hosting": "/guides/framework-examples/",
    "/providers/hosting/nextjs": "/guides/framework-examples/",
    "/providers/hosting/cloudflare-worker": "/guides/framework-examples/",
    "/providers/hosting/generic-http": "/guides/framework-examples/",
    "/providers/webhooks": "/guides/webhooks/",
    "/providers/troubleshooting": "/guides/troubleshooting/",
    "/providers/sdk": "/guides/wag-sdk/",
    "/providers/prompt-kit": "/guides/framework-examples/",
    "/providers/mpp": "/guides/",
    "/providers/concepts/brokered-signup": "/start/how-it-works/",
    "/providers/concepts/identity-only-discovery": "/guides/auth-md/",
    "/providers/concepts/liability-and-terms": "/start/trust-and-limits/",
    "/providers/guides/serve-terms": "/guides/auth-md/",
    "/providers/guides/error-codes": "/reference/error-codes/",
    "/providers/guides/publish-context-guide": "/guides/",
    "/providers/guides/publish-discovery": "/guides/auth-md/",
    "/providers/guides/validate-and-register": "/guides/",
    "/providers/guides/verify-assertions": "/reference/token-contract/",
    "/providers/guides/issue-signup-receipt": "/guides/",
    "/providers/guides/abuse-reporting": "/guides/",
    "/providers/guides/production-checklist": "/guides/troubleshooting/",
    "/providers/reference-vaporcloud": "/guides/sandbox-testing/",

    // Reference renames & removals.
    "/reference/broker-http": "/reference/oauth-and-federation/",
    "/reference/mcp-tools": "/reference/",
    "/reference/pdp-and-sidecar-protocol": "/reference/token-contract/",

    // Retired Demo Network section.
    "/demo": "/guides/sandbox-testing/",

    // Retired Contribute section.
    "/contribute": "/",
    "/contribute/docs": "/",
    "/contribute/local-development": "/",
    "/contribute/spec": "/",

    // Retired and renamed FAQ pages.
    "/faq/brokered-identity-vs-enterprise-workload-iam": "/faq/agent-registrar-vs-enterprise-iam/",
    "/faq/does-agent-registrar-store-api-keys": "/faq/does-agent-registrar-store-client-secrets/",
    "/faq/what-happens-if-the-broker-goes-down": "/faq/what-happens-during-an-outage/",
    "/faq/can-an-ai-agent-legally-accept-terms": "/faq/",
    "/faq/cut-mcp-context-token-bloat-with-policy-packs": "/faq/",
    "/faq/dedicated-email-inbox-for-ai-agent": "/faq/",
    "/faq/how-does-mcp-gateway-policy-work-with-idp": "/faq/agent-registrar-vs-enterprise-iam/",
    "/faq/local-mcp-router-vs-hosted-mcp-proxy": "/faq/does-agent-registrar-sit-in-request-path/",
    "/faq/require-slack-or-telegram-approval-for-mcp-tools": "/faq/",
    "/faq/restrict-postgres-clickhouse-mcp-to-read-only-sql": "/faq/",
    "/faq/should-i-give-my-ai-agent-my-password-manager": "/faq/",
    "/faq/stripe-projects-vs-agent-identity-protocol": "/faq/",
    "/faq/claimable-resources-vs-brokered-signup": "/faq/",
    "/faq/agent-signup-json-vs-a2a-agent-card": "/guides/auth-md/",
    "/faq/what-is-well-known-agent-signup-json": "/guides/auth-md/",
    "/faq/do-i-need-account-or-sdk-for-agent-signups": "/start/quickstart/",
    "/faq/let-ai-agents-sign-up-without-removing-captcha": "/guides/",
    "/faq/prevent-ai-agent-abuse-on-free-tier": "/guides/",
    "/faq/what-happens-if-an-ai-agent-abuses-my-service": "/faq/how-to-revoke-an-ai-agent-access/",
    "/faq/let-claude-code-sign-up-for-services": "/guides/inbound-federation/",
    "/faq/let-cursor-or-codex-sign-up-for-apis": "/guides/human-mcp-oauth/",
    "/faq/how-can-an-ai-agent-pass-email-verification": "/faq/",
    "/faq/what-does-verified-provider-mean": "/start/trust-and-limits/",
    "/faq/is-human-verified-kyc": "/start/trust-and-limits/",
    "/faq/brokered-signup-vs-oauth-and-mcp": "/start/how-it-works/",
  }),
});
