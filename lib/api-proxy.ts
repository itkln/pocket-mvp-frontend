const backendURL = process.env.INTERNAL_API_URL ?? "http://localhost:8080";

export type APIProxyContext = {
  params: Promise<{ path?: string[] }>;
};

// Browsers say which page sent a request. Only this site's own pages may change anything: the
// session cookie alone is not enough, because it is also sent from sibling subdomains and other
// ports of the host. Requests without these headers do not come from a page (scripts, health checks).
// A page elsewhere cannot set X-Forwarded-Host without a CORS preflight, which this proxy never allows.
function fromThisSite(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = headers.get("origin");
  if (origin === null) return true;
  if (!URL.canParse(origin)) return false;
  const hosts = [headers.get("host"), headers.get("x-forwarded-host")?.split(",")[0].trim()];
  return hosts.includes(new URL(origin).host);
}

export async function proxyAPIRequest(request: Request, context: APIProxyContext) {
  const safe = request.method === "GET" || request.method === "HEAD";
  if (!safe && !fromThisSite(request.headers)) {
    return Response.json(
      { error: { code: "origin_not_allowed", message: "This page may not send the request." } },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { path = [] } = await context.params;
  const sourceURL = new URL(request.url);
  // Segments arrive decoded; encoding them again keeps an ID from adding a path or a query.
  const targetURL = new URL(
    `/api/v1/${path.map((segment) => encodeURIComponent(segment)).join("/")}`,
    backendURL,
  );
  if (!targetURL.pathname.startsWith("/api/v1/")) return new Response(null, { status: 404 });
  targetURL.search = sourceURL.search;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("origin");
  headers.delete("content-length");

  const upstream = await fetch(targetURL, {
    method: request.method,
    headers,
    body: safe ? undefined : await request.arrayBuffer(),
    redirect: "manual",
  });

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  responseHeaders.delete("transfer-encoding");
  responseHeaders.delete("access-control-allow-origin");
  responseHeaders.delete("access-control-allow-credentials");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
