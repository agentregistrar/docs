const AGENT_UA_RE = /Claude-User|ChatGPT-User|Perplexity-User/i;
const SITE_ORIGIN = "https://agentregistrar.dev";
const FILE_EXT_RE = /\.[a-z0-9]{1,8}$/i;

function sanitizePathname(rawUrl) {
  const { pathname } = new URL(rawUrl);
  return pathname
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/[^\x20-\x7e]/g, "?")
    .slice(0, 256);
}

function wantsMarkdown(request) {
  const accept = (request.headers.get("accept") || "").toLowerCase();
  if (accept.includes("text/markdown")) return true;
  const ua = request.headers.get("user-agent") || "";
  return AGENT_UA_RE.test(ua) && !accept.includes("text/html");
}

function isTrailingSlashUpgrade(requestUrl, response) {
  if (response.status !== 307) return false;
  const location = response.headers.get("location");
  if (!location) return false;
  try {
    const target = new URL(location, requestUrl.origin);
    return (
      target.origin === requestUrl.origin &&
      target.pathname === `${requestUrl.pathname}/` &&
      target.search === requestUrl.search
    );
  } catch {
    return false;
  }
}

function buildMarkdown404(pathname) {
  return [
    "# Error 404: Documentation page not found",
    "",
    `The path \`${pathname}\` does not exist on \`${SITE_ORIGIN}/docs\`.`,
    "",
    "## Documentation indexes",
    "",
    `- Agent documentation index: [${SITE_ORIGIN}/docs/llms.txt](${SITE_ORIGIN}/docs/llms.txt)`,
    `- Full documentation Markdown bundle: [${SITE_ORIGIN}/docs/llms-full.txt](${SITE_ORIGIN}/docs/llms-full.txt)`,
    `- Documentation home: [${SITE_ORIGIN}/docs/](${SITE_ORIGIN}/docs/)`,
    `- Sitemap: [${SITE_ORIGIN}/docs/sitemap-index.xml](${SITE_ORIGIN}/docs/sitemap-index.xml)`,
    `- Broker index: [${SITE_ORIGIN}/llms.txt](${SITE_ORIGIN}/llms.txt)`,
    "",
  ].join("\n");
}

function markdown404Response(request, rawUrl) {
  const pathname = sanitizePathname(rawUrl);
  const body = request.method === "HEAD" ? null : buildMarkdown404(pathname);
  return new Response(body, {
    status: 404,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept, User-Agent",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    const hasExtension = FILE_EXT_RE.test(url.pathname);
    const negotiateMarkdown = !hasExtension && wantsMarkdown(request);

    if (negotiateMarkdown) {
      const canonicalDir = url.pathname.endsWith("/")
        ? url.pathname
        : `${url.pathname}/`;
      const mdUrl = new URL(`${canonicalDir}index.md`, url.origin);
      const mdResponse = await env.ASSETS.fetch(
        new Request(mdUrl, { method: request.method }),
      );

      if (mdResponse.status === 200) {
        const headers = new Headers(mdResponse.headers);
        headers.set("Content-Type", "text/markdown; charset=utf-8");
        headers.set("Vary", "Accept, User-Agent");
        headers.set("Cache-Control", "public, max-age=300, must-revalidate");
        headers.set("Link", `<${SITE_ORIGIN}${canonicalDir}>; rel="canonical"`);
        if (request.method === "HEAD") {
          await mdResponse.body?.cancel();
          return new Response(null, { status: 200, headers });
        }
        return new Response(mdResponse.body, { status: 200, headers });
      }
      await mdResponse.body?.cancel();
    }

    const response = await env.ASSETS.fetch(request);

    if (isTrailingSlashUpgrade(url, response)) {
      const headers = new Headers(response.headers);
      headers.set("Vary", "Accept, User-Agent");
      await response.body?.cancel();
      return new Response(null, { status: 308, headers });
    }

    if (response.status >= 300 && response.status < 400) {
      return response;
    }

    if (response.status === 404) {
      await response.body?.cancel();
      if (wantsMarkdown(request)) {
        return markdown404Response(request, request.url);
      }
      const assetResponse = await env.ASSETS.fetch(
        new URL("/docs/404.html", request.url),
      );
      const headers = new Headers(assetResponse.headers);
      headers.set("Vary", "Accept, User-Agent");
      if (request.method === "HEAD") {
        await assetResponse.body?.cancel();
        return new Response(null, { status: 404, headers });
      }
      return new Response(assetResponse.body, { status: 404, headers });
    }

    const headers = new Headers(response.headers);
    if (!hasExtension) {
      headers.set("Vary", "Accept, User-Agent");
    }

    if (request.method === "HEAD") {
      await response.body?.cancel();
      return new Response(null, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
