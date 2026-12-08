import { withBase } from "@cloudflare/nimbus-docs/runtime";

export interface DocSection {
  label: string;
  slug: string;
}

export interface FaqIndexEntry {
  question: string;
  answer: string;
}

export interface BuildDocsJsonLdInput {
  currentSlug: string;
  title: string;
  description?: string;
  body?: string;
  siteOrigin: string;
  baseUrl: string;
  imageUrl?: string;
  lastUpdated?: Date;
}

export type JsonLdNode = Record<string, unknown>;

export const DOC_SECTIONS: Record<string, DocSection> = {
  start: { label: "Start", slug: "/start/" },
  "mcp-gateways": { label: "Team MCP", slug: "/mcp-gateways/" },
  agents: { label: "Agents", slug: "/agents/" },
  providers: { label: "Providers", slug: "/providers/" },
  reference: { label: "Reference", slug: "/reference/" },
  faq: { label: "FAQ", slug: "/faq/" },
};

const FAQ_INDEX_LINE_RE = /^-\s+\[([^\]]+)\]\(([^)]+)\)\s+-\s+(.+)$/;

/**
 * Strips inline Markdown formatting into plain ASCII-friendly text for JSON-LD.
 */
export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts the first prose paragraph from an FAQ leaf MDX body.
 */
export function firstFaqParagraph(body: string | undefined): string {
  if (!body) return "";
  const paragraphs = body
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(
      (block) =>
        block &&
        !block.startsWith("#") &&
        !block.startsWith("import ") &&
        !block.startsWith("```"),
    );
  if (paragraphs.length === 0) return "";
  return stripInlineMarkdown(paragraphs[0]);
}

/**
 * Parses question/answer bullets from `src/content/docs/faq/index.mdx`.
 */
export function extractFaqIndexEntries(body: string | undefined): FaqIndexEntry[] {
  if (!body) return [];
  const entries: FaqIndexEntry[] = [];
  for (const rawLine of body.replace(/\r\n?/g, "\n").split("\n")) {
    const match = rawLine.trim().match(FAQ_INDEX_LINE_RE);
    if (!match) continue;
    const question = stripInlineMarkdown(match[1]);
    const answer = stripInlineMarkdown(match[3]);
    if (question && answer) {
      entries.push({ question, answer });
    }
  }
  return entries;
}

function normalizeSlug(slug: string): string {
  const trimmed = slug.trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}` : "/";
}

function buildBreadcrumbList(
  items: Array<{ name: string; item: string }>,
): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: entry.item,
    })),
  };
}

/**
 * Builds Schema.org JSON-LD nodes for docs section indexes and leaf pages.
 * Returns an empty list for the docs home page (`/`), where NimbusHead emits WebSite.
 */
export function buildDocsJsonLd(input: BuildDocsJsonLdInput): JsonLdNode[] {
  const normalizedSlug = normalizeSlug(input.currentSlug);
  if (normalizedSlug === "/") return [];

  const sectionKey = normalizedSlug.slice(1).split("/")[0] ?? "";
  const section = DOC_SECTIONS[sectionKey];
  if (!section) return [];

  const isSectionIndex = normalizedSlug === `/${sectionKey}`;
  const origin = input.siteOrigin.replace(/\/+$/, "");
  const docsHomeUrl = `${origin}${withBase("/", input.baseUrl)}`;
  const sectionUrl = `${origin}${withBase(section.slug, input.baseUrl)}`;
  const pageUrl = `${origin}${withBase(`${normalizedSlug}/`, input.baseUrl)}`;
  const organizationId = `${origin}/#organization`;

  const publisher = {
    "@type": "Organization",
    "@id": organizationId,
    name: "Agent Registrar",
    url: `${origin}/`,
    logo: {
      "@type": "ImageObject",
      url: `${origin}/apple-icon.png`,
    },
  };
  const author = {
    "@type": "Organization",
    "@id": organizationId,
    name: "Agent Registrar",
    url: `${origin}/`,
  };
  const isPartOf = {
    "@type": "WebSite",
    name: "Agent Registrar Docs",
    url: docsHomeUrl,
  };
  const dateModified =
    input.lastUpdated instanceof Date && !Number.isNaN(input.lastUpdated.getTime())
      ? input.lastUpdated.toISOString()
      : undefined;

  const buildArticleNode = (articleType: string | string[]): JsonLdNode => ({
    "@context": "https://schema.org",
    "@type": articleType,
    headline: input.title,
    ...(input.description ? { description: input.description } : {}),
    url: pageUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": pageUrl,
    },
    inLanguage: "en",
    articleSection: section.label,
    ...(input.imageUrl ? { image: input.imageUrl } : {}),
    ...(dateModified ? { dateModified } : {}),
    author,
    publisher,
    isPartOf,
  });

  if (sectionKey === "faq" && isSectionIndex) {
    const entries = extractFaqIndexEntries(input.body);
    const nodes: JsonLdNode[] = [];
    if (entries.length > 0) {
      nodes.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        url: pageUrl,
        name: input.title,
        ...(input.description ? { description: input.description } : {}),
        inLanguage: "en",
        mainEntity: entries.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      });
    }
    nodes.push(
      buildBreadcrumbList([
        { name: "Docs", item: docsHomeUrl },
        { name: section.label, item: sectionUrl },
      ]),
    );
    return nodes;
  }

  if (isSectionIndex) {
    return [
      buildBreadcrumbList([
        { name: "Docs", item: docsHomeUrl },
        { name: section.label, item: sectionUrl },
      ]),
    ];
  }

  if (sectionKey === "faq") {
    const answerText = firstFaqParagraph(input.body) || input.description || "";
    return [
      buildArticleNode("Article"),
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: input.title,
            acceptedAnswer: {
              "@type": "Answer",
              text: answerText,
            },
          },
        ],
      },
      buildBreadcrumbList([
        { name: "Docs", item: docsHomeUrl },
        { name: section.label, item: sectionUrl },
        { name: input.title, item: pageUrl },
      ]),
    ];
  }

  return [
    buildArticleNode(["TechArticle", "Article"]),
    buildBreadcrumbList([
      { name: "Docs", item: docsHomeUrl },
      { name: section.label, item: sectionUrl },
      { name: input.title, item: pageUrl },
    ]),
  ];
}
