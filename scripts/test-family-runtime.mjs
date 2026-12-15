// Optional local runtime check. See docs/family.md for setup.
import { createRequire } from "node:module";
import { resolve } from "node:path";
const { Miniflare } = createRequire(
  resolve(process.env.FAMILY_TEST_TOOLS || ".", "package.json"),
)("miniflare");
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
let code;
const mf = new Miniflare({
  host: "127.0.0.1",
  modules: true,
  compatibilityDate: "2025-06-01",
  script:
    readFileSync("functions/api/family/[[path]].js", "utf8").replace(/import \{ profiles \} from .*?;/, readFileSync("src/data/learning-profiles.js", "utf8")) +
    "\nexport default {fetch(request,env){return onRequest({request,env})}}",
  d1Databases: ["FAMILY_DB"],
  bindings: {
    FAMILY_SECRET: crypto.randomUUID(),
    FAMILY_ORIGIN: "https://family.test",
    RESEND_API_KEY: "local-fake",
    GOOGLE_CLIENT_ID: "local-client",
    GOOGLE_CLIENT_SECRET: "local-only",
  },
  outboundService: async (request) => {
    if (request.url === "https://oauth2.googleapis.com/token")
      return Response.json({ access_token: "fake" });
    if (request.url === "https://openidconnect.googleapis.com/v1/userinfo")
      return Response.json({ sub: "mock-user", email_verified: true });
    assert.equal(request.url, "https://api.resend.com/emails");
    code = (await request.json()).text.match(/\d{6}/)[0];
    return Response.json({});
  },
});
try {
  const db = await mf.getD1Database("FAMILY_DB");
  const migration = readFileSync("migrations/0001_family.sql", "utf8") + (process.env.FAMILY_PREMIGRATED ? readFileSync("migrations/0002_learning_profiles.sql","utf8") : "");
  for (const stmt of migration.split(";"))
    if (stmt.trim()) await db.prepare(stmt).run();
  const call = async (op, data, cookie = "") =>
    mf.dispatchFetch("https://family.test/api/family/" + op, {
      redirect: "manual",
      method: data ? "POST" : "GET",
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        "content-type": "application/json",
        origin: "https://family.test",
        cookie,
      },
    });
  assert.equal((await call("status")).status, 200);
  const start = await call("email", {
    adult: true,
    email: "parent@example.test",
  });
  assert.equal(start.status, 200);
  const check = start.headers.get("set-cookie").split(";")[0];
  const r = await call("verify", { code }, check);
  assert.equal(r.status, 200);
  const session = r.headers.get("set-cookie").split(";")[0];
  assert.equal(
    (await call("pin", { slug: "cloud-jam", save: true }, session)).status,
    200,
  );
  assert.deepEqual((await (await call("status", null, session)).json()).pins, [
    "cloud-jam",
  ]);
  const day = Math.floor(Date.now() / 86400000);
  const report = { day, correct: 3, practice: 1, confirm: true };
  const learning = async () =>
    (await (await call("status", null, session)).json()).learning;
  assert.deepEqual(await learning(), []);
  assert.equal((await call("learning", report)).status, 401);
  assert.equal(
    (await call("learning", { ...report, confirm: false }, session)).status,
    400,
  );
  assert.equal((await call("learning", report, session)).status, 200);
  assert.equal(
    (await call("learning", { ...report, correct: 2, practice: 4 }, session))
      .status,
    200,
  );
  assert.deepEqual(await learning(), [{ day, correct: 3, practice: 5, activities: [] }]);
  const activities = ["island-hops"];
  assert.equal((await call("learning", { ...report, activities }, session)).status, 200);
  assert.deepEqual(await learning(), [{ day, correct: 3, practice: 5, activities }]);
  assert.equal(
    (await call("learning", { day, remove: true, confirm: true }, session))
      .status,
    200,
  );
  assert.deepEqual(await learning(), []);
  const { id } = await db.prepare("SELECT id FROM family_accounts").first();
  await db.batch(
    Array.from({ length: 30 }, (_, i) =>
      db
        .prepare("INSERT INTO family_learning(account,day,correct,practice) VALUES(?,?,1,1)")
        .bind(id, day - i - 1),
    ),
  );
  assert.equal((await call("learning", report, session)).status, 200);
  const days = await learning();
  assert.equal(days.length, 30);
  assert.equal(days.at(-1).day, day - 29);
  assert.equal((await call("delete", { confirm: true }, session)).status, 200);
  assert.equal(
    (await db.prepare("SELECT count(*) n FROM family_learning").first()).n,
    0,
  );
  assert.equal(
    (await db.prepare("SELECT count(*) n FROM family_saves").first()).n,
    0,
  );
  const auth = await call("google", { adult: true, lang: "zh" });
  const nonce = new URL((await auth.json()).url).searchParams.get("state");
  const result = await call(
    "callback?code=fake&state=" + nonce,
    null,
    auth.headers.get("set-cookie").split(";")[0],
  );
  assert.equal(result.status, 303);
  assert.equal(
    result.headers.get("location"),
    "https://family.test/zh/family/",
  );
  assert.equal(
    (
      await (
        await call(
          "status",
          null,
          result.headers.get("set-cookie").split(";")[0],
        )
      ).json()
    ).signedIn,
    true,
  );
  console.log("PASS local Cloudflare workerd + D1, mocked email and Google");
} finally {
  await mf.dispose();
}
