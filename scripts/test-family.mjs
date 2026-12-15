// Run in Node 23+ with no network or production credentials.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { onRequest } from "../functions/api/family/[[path]].js";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("migrations/0001_family.sql", "utf8"));
const origin = "https://family.test";
const env = {
  FAMILY_DB: {
    prepare(query) {
      const stmt = db.prepare(query);
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args),
            all: () => ({ results: stmt.all(...args) }),
            run: () => stmt.run(...args),
          };
        },
      };
    },
    batch: (items) => items.map((i) => i.run()),
  },
  FAMILY_SECRET: crypto.randomUUID(),
  FAMILY_ORIGIN: origin,
  GOOGLE_CLIENT_ID: "test",
  GOOGLE_CLIENT_SECRET: "test",
  RESEND_API_KEY: "test",
};
let otp,
  sent = 0,
  verified = true,
  mailOK = true;
globalThis.fetch = async (url, opts) => {
  if (url === "https://api.resend.com/emails") {
    const mail = JSON.parse(opts.body);
    assert.equal(mail.from, "EduGameHQ <login@login.edugamehq.com>");
    otp = mail.text.match(/\d{6}/)[0];
    sent++;
    return Response.json({}, { status: mailOK ? 200 : 400 });
  }
  if (url === "https://oauth2.googleapis.com/token") {
    assert.equal(
      opts.body.get("redirect_uri"),
      origin + "/api/family/callback",
    );
    assert.equal(opts.body.get("code_verifier").length, 43);
    return Response.json({ access_token: "fake" });
  }
  if (url === "https://openidconnect.googleapis.com/v1/userinfo") {
    assert.equal(opts.headers.Authorization, "Bearer fake");
    return Response.json({ sub: "subject", email_verified: verified });
  }
  throw Error("Unexpected network");
};
function call(op, body, cookie = "", source = origin, bindings = env) {
  return onRequest({
    env: bindings,
    request: new Request(origin + "/api/family/" + op, {
      headers: {
        Cookie: cookie,
        Origin: source,
        "CF-Connecting-IP": "192.0.2.3",
        "Content-Type": "application/json",
      },
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    }),
  });
}
const cookieOf = (r) => r.headers.getSetCookie()[0].split(";")[0];
const status = async (c) => (await call("status", null, c)).json();
const start = (email) => call("email", { adult: true, email });
const email = "parent@example.test";
assert.equal((await call("status", null, "", origin, {})).status, 503);
assert.equal((await call("email", { email })).status, 400);
assert.equal(
  (await call("google", { adult: true }, "", "https://other.test")).status,
  403,
);
assert.equal((await call("pin", { slug: "abc", save: true })).status, 401);
assert.equal(sent, 0);
const first = await start(email);
const challenge = cookieOf(first);
assert.equal(
  (await call("email", { adult: true, email }, challenge)).status,
  429,
);
assert.equal(sent, 1);
assert.equal((await call("verify", { code: otp })).status, 400);
const login = await call("verify", { code: otp }, challenge);
assert.match(login.headers.get("Set-Cookie"), /HttpOnly; Secure; SameSite=Lax/);
const user = cookieOf(login);
assert.equal((await call("verify", { code: otp }, challenge)).status, 400);
assert.equal(
  (await call("pin", { slug: "../invalid", save: true }, user)).status,
  400,
);
assert.equal(
  (await call("pin", { slug: "mathtrainer", save: true }, user)).status,
  400,
);
assert.equal(
  (await call("pin", { slug: "star-shell-abacus", save: true }, user)).status,
  200,
);
assert.deepEqual((await status(user)).pins, ["star-shell-abacus"]);
// Simulate the next time window and a second browser with no cookies.
db.exec("DELETE FROM family_limits");
const secondDeviceChallenge = cookieOf(await start(email));
const secondDevice = cookieOf(
  await call("verify", { code: otp }, secondDeviceChallenge),
);
assert.notEqual(secondDevice, user);
assert.deepEqual((await status(secondDevice)).pins, ["star-shell-abacus"]);
const day = Math.floor(Date.now() / 86400000);
const item = { day, correct: 3, practice: 1, confirm: true };
assert.deepEqual((await status(secondDevice)).learning, []);
for (const bad of [
  { confirm: false },
  { day: day - 9 },
  { correct: 3.1 },
  { practice: 8 },
  { activities: ["unknown"] },
  { activities: ["seed-voyage","seed-voyage"] },
  { name: "x" },
]) {
  assert.equal((await call("learning", { ...item, ...bad }, user)).status, 400);
}
assert.equal((await call("learning", item)).status, 401);
assert.equal((await call("learning", item, user)).status, 200);
// A pilot account and its saved day survive the additive migration.
const originalJournal = [{ day, correct: 3, practice: 1, activities: [] }];
assert.deepEqual((await status(user)).learning, originalJournal);
if (process.env.FAMILY_PREMIGRATED) db.exec(readFileSync("migrations/0002_learning_profiles.sql", "utf8"));
assert.deepEqual((await status(user)).learning, originalJournal);
assert.equal(
  (await call("learning", { ...item, correct: 1, practice: 4, activities: ["valley-mail-bridge"] }, secondDevice))
    .status,
  200,
);
assert.equal((await call("learning", { ...item, practice: 0, correct: 0, activities: ["seed-voyage"] }, user)).status, 200);
assert.deepEqual((await status(user)).learning, [
  { day, correct: 3, practice: 5, activities: ["seed-voyage","valley-mail-bridge"] },
]);
assert.equal(
  (await call("learning", { day, remove: true, confirm: true }, secondDevice))
    .status,
  200,
);
assert.deepEqual((await status(user)).learning, []);
assert.equal((await call("learning", item, user)).status, 200);
const second = cookieOf(await start("another@example.test"));
for (let i = 0; i < 5; i++)
  assert.equal(
    (
      await call(
        "verify",
        { code: otp === "000000" ? "111111" : "000000" },
        second,
      )
    ).status,
    400,
  );
assert.equal((await call("verify", { code: otp }, second)).status, 400);
const third = cookieOf(await start("third@example.test"));
db.exec("UPDATE family_challenges SET expires=0");
assert.equal((await call("verify", { code: otp }, third)).status, 400);
mailOK = false;
assert.equal((await start("fourth@example.test")).status, 503);
assert.equal(db.prepare("SELECT count(*) n FROM family_challenges").get().n, 0);
async function google() {
  const r = await call("google", { adult: true, lang: "ja" });
  const u = new URL((await r.json()).url);
  assert.equal(u.searchParams.get("scope"), "openid email");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  const op = "callback?code=fake&state=" + u.searchParams.get("state");
  assert.match((await call(op, null, "")).headers.get("location"), /failed/);
  const result = await call(op, null, cookieOf(r));
  assert.match(
    (await call(op, null, cookieOf(r))).headers.get("location"),
    /failed/,
  );
  return result;
}
verified = false;
assert.match((await google()).headers.get("location"), /failed/);
verified = true;
const googleLogin = await google();
assert.equal(googleLogin.headers.get("location"), origin + "/ja/family/");
const other = cookieOf(googleLogin);
assert.equal((await status(other)).signedIn, true);
assert.deepEqual((await status(other)).pins, []);
assert.deepEqual((await status(other)).learning, []);
assert.equal((await call("logout", {}, other)).status, 200);
assert.equal((await status(other)).signedIn, false);
assert.equal((await call("delete", { confirm: true }, user)).status, 200);
assert.equal((await status(user)).signedIn, false);
assert.equal((await status(secondDevice)).signedIn, false);
assert.equal(db.prepare("SELECT count(*) n FROM family_saves").get().n, 0);
assert.equal(db.prepare("SELECT count(*) n FROM family_learning").get().n, 0);
console.log(
  "PASS: disabled config, adult gate, CSRF, rate limits, browser binding, attempts, expiry, replay, delivery failure, OAuth, account isolation, logout, deletion",
);
