// Temporary private release. Every family route in _routes.json is gated,
// including provider callbacks. Nothing in the static build unlocks the API.
const gate = "/api/family/pilot";
const name = "__Host-ehq-pilot";
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
const denied = () => new Response("Not found", { status: 404, headers });
const encode = (value) => new TextEncoder().encode(value);
async function sign(secret, expires) {
  const key = await crypto.subtle.importKey(
    "raw",
    encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(
        await crypto.subtle.sign("HMAC", key, encode("pilot:" + expires)),
      ),
    ),
  );
}
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const secret = env.FAMILY_PILOT;
  if (
    !secret ||
    secret.length < 48 ||
    url.origin !== env.FAMILY_ORIGIN ||
    url.protocol !== "https:"
  )
    return denied();
  if (url.pathname === gate) {
    if (request.method === "GET") {
      return new Response(
        `<!doctype html><html lang="zh"><meta charset="utf-8"><title>EduGameHQ</title><p>EduGameHQ</p><script>
        const token=location.hash.slice(1);
        history.replaceState(null,"",location.pathname);
        if(token) fetch(location.pathname,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})})
          .then(r=>{if(r.ok) location.replace("/zh/family/");});
      </script></html>`,
        {
          headers: {
            ...headers,
            "Content-Type": "text/html; charset=utf-8",
            "Content-Security-Policy":
              "default-src 'none'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
          },
        },
      );
    }
    if (
      request.method !== "POST" ||
      request.headers.get("origin") !== url.origin ||
      request.headers.get("content-type") !== "application/json"
    )
      return denied();
    const body = await request.json().catch(() => null);
    if (body?.token !== secret) return denied();
    const expires = Date.now() + 3600000;
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        "Set-Cookie":
          name +
          "=" +
          expires +
          "." +
          (await sign(secret, expires)) +
          "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600",
      },
    });
  }
  const token = (request.headers.get("cookie") || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(name + "="))
    ?.slice(name.length + 1);
  const [expires, signature] = (token || "").split(".");
  if (
    !/^\d{13}$/.test(expires) ||
    Number(expires) <= Date.now() ||
    signature !== (await sign(secret, expires))
  )
    return denied();
  const response = await next();
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(headers)) out.headers.set(k, v);
  out.headers.set("X-Frame-Options", "DENY");
  return out;
}
