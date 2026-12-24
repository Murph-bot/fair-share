/**
 * Cloudflare Pages full-stack entry (_worker.js advanced mode).
 * Handles the API and photo routes in code, and serves static assets via the
 * ASSETS binding with an SPA fallback (Pages does not apply _redirects in
 * advanced mode, so the fallback lives here).
 */
import { handleApiRequest } from "./functions/api/[[path]]";
import { handlePhotoRequest } from "./functions/uploads/photos/[tripId]/[photoId]";
import type { Env } from "./functions/_shared/env";

const SECURITY_HEADERS = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
} as const;

function withHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith("/api/")) {
      return handleApiRequest(request, env);
    }

    const photoMatch = /^\/uploads\/photos\/([a-f0-9]{32})\/([a-f0-9]{32})$/.exec(path);
    if (photoMatch) {
      return handlePhotoRequest(request, env, photoMatch[1] ?? "", photoMatch[2] ?? "");
    }

    const assets = (env as unknown as { ASSETS: { fetch: (req: Request) => Promise<Response> } }).ASSETS;
    const response = await assets.fetch(request);

    // SPA fallback: unknown GET routes render the empty app shell. index.html is the prerendered
    // home, and Pages serves it (status 200) for unknown routes, so a page carrying the home-only
    // boot script on any other path is that fallback too.
    if (request.method === "GET") {
      const shell = async (): Promise<Response> => {
        const res = await assets.fetch(new Request(new URL("/shell", request.url)));
        return withHeaders(
          new Response(res.body, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          }),
        );
      };
      if (response.status === 404) {
        return shell();
      }
      if (path !== "/" && path !== "/index.html" && response.headers.get("Content-Type")?.includes("text/html")) {
        const html = await response.text();
        if (html.includes('src="./prerender-boot.js"')) {
          return shell();
        }
        return withHeaders(new Response(html, { status: response.status, headers: response.headers }));
      }
    }

    return withHeaders(response);
  },
};
