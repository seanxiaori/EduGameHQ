import { profiles } from "../../src/data/learning-profiles.js";

const published = new Set(profiles.map(({ slug }) => slug));

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  const game = url.pathname.match(/^\/(?:[^/]+\/)?games\/([^/]+)(?:\/index\.html|\/)?$/);
  if (!game || published.has(game[1]) || !["GET", "HEAD"].includes(request.method)) {
    return next();
  }

  // Pages can serve a previous deployment's HTML on a miss. Fetch the current
  // multilingual error page explicitly so retired players cannot reappear.
  const page = await env.ASSETS.fetch(new URL("/404", url).href);
  return new Response(request.method === "HEAD" ? null : page.body, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
