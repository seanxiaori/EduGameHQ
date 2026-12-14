import { onRequest } from "../functions/_middleware.js";
import assert from "node:assert/strict";
const origin = "https://family.test",
  secret = crypto.randomUUID() + crypto.randomUUID();
const env = { FAMILY_ORIGIN: origin, FAMILY_PILOT: secret };
const call = (path, cookie = "", token, e = env) =>
  onRequest({
    request: new Request(origin + path, {
      method: token ? "POST" : "GET",
      body: token ? JSON.stringify({ token }) : undefined,
      headers: { cookie, origin, "content-type": "application/json" },
    }),
    env: e,
    next: async () => new Response("access"),
  });
const gate = "/api/family/pilot";
assert.equal((await call(gate, "", secret, {})).status, 404);
assert.equal((await call(gate, "", "bad")).status, 404);
const visit = await call(gate, "", secret);
assert.equal(visit.status, 204);
const cookie = visit.headers.get("set-cookie").split(";")[0];
assert(!cookie.includes(secret));
for (const path of [
  "/zh/family/",
  "/api/family/status",
  "/api/family/callback",
  "/api/family/email",
]) {
  assert.equal((await call(path)).status, 404);
  assert.equal((await call(path, cookie + "x")).status, 404);
  const a = await call(path, cookie);
  assert.equal(await a.text(), "access");
  assert.match(a.headers.get("Cache-Control"), /no-store/);
}
console.log("PASS gated page, status, callback and email");
