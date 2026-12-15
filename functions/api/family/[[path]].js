// Cloudflare Pages. No identity or provider credentials in client-side code.
import { profiles } from "../../../src/data/learning-profiles.js";
const publishedSlugs = new Set(profiles.map(p => p.slug));
const activitySlugs = new Set(profiles.slice(3).map(p => p.slug));
const base = "/api/family/";
const sessionKey = "__Host-family";
const challengeKey = "__Host-family-check";
const encode = (value) => new TextEncoder().encode(value);
const b64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const digest = async (value) =>
  b64(await crypto.subtle.digest("SHA-256", encode(value)));
const cookie = (key, value, ttl) =>
  key +
  "=" +
  value +
  "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
  ttl;
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
function reply(data, status = 200, cookies = []) {
  const response = Response.json(data, { status, headers });
  for (const item of cookies) response.headers.append("Set-Cookie", item);
  return response;
}

export async function onRequest({ request, env }) {
  try {
    return await handle(request, env);
  } catch {
    // Never log authorization codes, cookies, OAuth responses or email addresses.
    return reply({ error: "unavailable" }, 503);
  }
}

async function handle(req, env) {
  const url = new URL(req.url);
  const origin = env.FAMILY_ORIGIN;
  const db = env.FAMILY_DB;
  const fail = (code = 400) => reply({ error: "invalid" }, code);
  if (
    !db ||
    !env.FAMILY_SECRET ||
    env.FAMILY_SECRET.length < 32 ||
    url.origin !== origin ||
    url.protocol !== "https:"
  )
    return fail(503);
  const op = url.pathname.slice(base.length).replace(/\/$/, "");
  const google = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  const email = !!env.RESEND_API_KEY;
  const callback = origin + base + "callback";
  const now = Math.floor(Date.now() / 1000);
  const sql = (query, ...values) => db.prepare(query).bind(...values);
  const key = await crypto.subtle.importKey(
    "raw",
    encode(env.FAMILY_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = async (value) =>
    b64(await crypto.subtle.sign("HMAC", key, encode(value)));
  const read = (name) =>
    (req.headers.get("Cookie") || "")
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(name + "="))
      ?.slice(name.length + 1) || "";
  const check = read(challengeKey);
  const session = await digest(read(sessionKey));
  const actor = await sql(
    "SELECT account FROM family_sessions WHERE hash=? AND expires>?",
    session,
    now,
  ).first();
  const account = actor?.account;
  const clear = cookie(challengeKey, "", 0);
  async function signIn(id) {
    const token = random();
    const ttl = 30 * 86400;
    await db.batch([
      sql("INSERT OR IGNORE INTO family_accounts VALUES(?,?)", id, now),
      sql(
        "DELETE FROM family_sessions WHERE hash=? OR expires<=?",
        session,
        now,
      ),
      sql(
        "INSERT INTO family_sessions VALUES(?,?,?)",
        await digest(token),
        id,
        now + ttl,
      ),
    ]);
    return [cookie(sessionKey, token, ttl), clear];
  }
  if (req.method === "GET" && op === "status") {
    const pins = account
      ? (
          await sql(
            "SELECT slug FROM family_saves WHERE account=? ORDER BY saved DESC",
            account,
          ).all()
        ).results.map((x) => x.slug).filter((slug) => publishedSlugs.has(slug))
      : [];
    const learning = account
      ? (
          await sql(
            "SELECT * FROM family_learning WHERE account=? ORDER BY day DESC",
            account,
          ).all()
        ).results.map(({ day, correct, practice, activities }) => ({
          day, correct, practice, activities: JSON.parse(activities || "[]"),
        }))
      : [];
    return reply({ google, email, signedIn: !!account, pins, learning });
  }
  if (req.method === "GET" && op === "callback" && google) {
    let destination = "/family/";
    const redirect = (ok, cookies = [clear]) => {
      const response = new Response(null, {
        status: 303,
        headers: {
          ...headers,
          Location: origin + destination + (ok ? "" : "?failed=1"),
        },
      });
      for (const c of cookies) response.headers.append("Set-Cookie", c);
      return response;
    };
    const code = url.searchParams.get("code");
    if (
      !code ||
      !check ||
      url.searchParams.get("state") !== (await mac("state:" + check))
    )
      return redirect(false, []);
    const used = await sql(
      "DELETE FROM family_challenges WHERE hash=? AND identity='google' AND expires>? RETURNING answer",
      await digest(check),
      now,
    ).first();
    if (!used) return redirect(false);
    destination = used.answer;
    try {
      const exchange = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        redirect: "manual",
        body: new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          code_verifier: check,
          redirect_uri: callback,
          grant_type: "authorization_code",
        }),
      });
      if (!exchange.ok) return redirect(false);
      const { access_token } = await exchange.json();
      if (!access_token) return redirect(false);
      // Only trust UserInfo from Google with the token obtained by this server.
      const info = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          redirect: "manual",
          headers: { Authorization: "Bearer " + access_token },
        },
      );
      if (!info.ok) return redirect(false);
      const { sub, email_verified } = await info.json();
      if (typeof sub !== "string" || !sub || email_verified !== true)
        return redirect(false);
      return redirect(true, await signIn(await mac("google:" + sub)));
    } catch {
      return redirect(false);
    }
  }
  if (
    req.method !== "POST" ||
    req.headers.get("Origin") !== origin ||
    req.headers.get("Content-Type")?.split(";")[0] !== "application/json"
  )
    return fail(403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail();
  if (op === "logout" || op === "delete") {
    if (op === "delete") {
      if (!account || body.confirm !== true) return fail();
      await sql("DELETE FROM family_accounts WHERE id=?", account).run();
    } else await sql("DELETE FROM family_sessions WHERE hash=?", session).run();
    return reply({ ok: true }, 200, [cookie(sessionKey, "", 0), clear]);
  }
  if (op === "learning") {
    if (!account) return fail(401);
    const { day, correct, practice, activities = [] } = body;
    const today = Math.floor(now / 86400);
    if (!Number.isSafeInteger(day) || body.confirm !== true) return fail();
    if (body.remove === true) {
      await sql(
        "DELETE FROM family_learning WHERE account=? AND day=?",
        account,
        day,
      ).run();
      return reply({ ok: true });
    }
    // Only a deliberate snapshot for the parent's local calendar day.
    if (
      Math.abs(today - day) > 1 ||
      !Number.isInteger(correct) ||
      correct < 0 ||
      correct > 9999 ||
      !Number.isInteger(practice) ||
      practice < 0 ||
      practice > 7 ||
      !Array.isArray(activities) ||
      activities.length > activitySlugs.size ||
      activities.some(slug => !activitySlugs.has(slug)) ||
      new Set(activities).size !== activities.length ||
      (!correct && !practice && !activities.length) ||
      Object.keys(body).some(
        (k) => !["day", "correct", "practice", "activities", "confirm"].includes(k),
      )
    )
      return fail();
    const saveDay = () => db.batch([
      activities.length === 0 ? sql(
        `INSERT INTO family_learning(account,day,correct,practice) VALUES(?,?,?,?)
         ON CONFLICT(account,day) DO UPDATE SET correct=MAX(correct,excluded.correct),
         practice=practice | excluded.practice`,
        account, day, correct, practice,
      ) : sql(
        `INSERT INTO family_learning(account,day,correct,practice,activities) VALUES(?,?,?,?,?)
         ON CONFLICT(account,day) DO UPDATE SET
           correct=MAX(correct,excluded.correct), practice=practice | excluded.practice,
           activities=(SELECT json_group_array(value) FROM (
             SELECT value FROM json_each(family_learning.activities)
             UNION SELECT value FROM json_each(excluded.activities)
           ))`,
        account,
        day,
        correct,
        practice,
        JSON.stringify(activities),
      ),
      sql(
        "DELETE FROM family_learning WHERE account=? AND day NOT IN (SELECT day FROM family_learning WHERE account=? ORDER BY day DESC LIMIT 30)",
        account,
        account,
      ),
    ]);
    try {
      await saveDay();
    } catch (error) {
      // Existing pilot databases may still be on 0001 at the first confirmed sync.
      if (!activities.length || !/no column named activities|no such column: (?:family_learning\.)?activities/i.test(String(error))) throw error;
      try {
        await sql("ALTER TABLE family_learning ADD COLUMN activities TEXT NOT NULL DEFAULT '[]'").run();
      } catch (concurrent) {
        // Another device can finish the same additive migration first.
        if (!/duplicate column name: activities/i.test(String(concurrent))) throw concurrent;
      }
      await saveDay();
    }
    return reply({ ok: true });
  }
  if (op === "pin") {
    if (!account) return fail(401);
    const slug = body.slug;
    if (
      typeof slug !== "string" ||
      !/^[a-zA-Z0-9_-]{1,150}$/.test(slug) ||
      (body.save && !publishedSlugs.has(slug)) ||
      typeof body.save !== "boolean"
    )
      return fail();
    if (body.save) {
      const saved = await sql(
        "INSERT OR IGNORE INTO family_saves SELECT ?,?,? WHERE (SELECT count(*) FROM family_saves WHERE account=? AND slug IN (SELECT value FROM json_each(?)))<100 RETURNING slug",
        account,
        slug,
        now,
        account,
        JSON.stringify([...publishedSlugs]),
      ).first();
      if (
        !saved &&
        !(await sql(
          "SELECT slug FROM family_saves WHERE account=? AND slug=?",
          account,
          slug,
        ).first())
      )
        return fail(409);
    } else
      await sql(
        "DELETE FROM family_saves WHERE account=? AND slug=?",
        account,
        slug,
      ).run();
    return reply({ ok: true });
  }
  if (op === "verify" && email) {
    if (!check || typeof body.code !== "string" || !/^\d{6}$/.test(body.code))
      return fail();
    const hash = await digest(check);
    const answer = await mac(check + ":" + body.code);
    const row = await sql(
      "UPDATE family_challenges SET attempts=attempts+1 WHERE hash=? AND identity!='google' AND expires>? AND attempts<5 RETURNING answer",
      hash,
      now,
    ).first();
    if (!row || row.answer !== answer) return fail();
    const consumed = await sql(
      "DELETE FROM family_challenges WHERE hash=? AND answer=? RETURNING identity",
      hash,
      answer,
    ).first();
    if (!consumed) return fail();
    return reply({ ok: true }, 200, await signIn(consumed.identity));
  }
  if (
    body.adult !== true ||
    !((op === "google" && google) || (op === "email" && email))
  )
    return fail();
  async function rate(label, limit, seconds) {
    const bucket = await mac(label + ":" + Math.floor(now / seconds));
    const row = await sql(
      "INSERT INTO family_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits",
      bucket,
      now + seconds,
      limit,
    ).first();
    return !!row;
  }
  if (!(await rate("ip:" + req.headers.get("CF-Connecting-IP"), 20, 3600)))
    return fail(429);
  await db.batch([
    sql("DELETE FROM family_limits WHERE expires<=?", now),
    sql("DELETE FROM family_challenges WHERE expires<=?", now),
  ]);
  const browser = random();
  const hash = await digest(browser);
  const cookies = [cookie(challengeKey, browser, 600)];
  async function issued(data) {
    if (check)
      await sql(
        "DELETE FROM family_challenges WHERE hash=?",
        await digest(check),
      ).run();
    return reply(data, 200, cookies);
  }
  if (op === "google") {
    const locale = [
      "zh",
      "es",
      "fr",
      "ja",
      "de",
      "pt-br",
      "ar",
      "ko",
      "he",
      "hi",
      "ru",
    ].includes(body.lang)
      ? "/" + body.lang
      : "";
    await sql(
      "INSERT INTO family_challenges VALUES(?,'google',?,0,?)",
      hash,
      locale + "/family/",
      now + 600,
    ).run();
    const params = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: callback,
      scope: "openid email",
      response_type: "code",
      state: await mac("state:" + browser),
      code_challenge: hash,
      code_challenge_method: "S256",
      prompt: "select_account",
    });
    return issued({
      url: "https://accounts.google.com/o/oauth2/v2/auth?" + params,
    });
  }
  const address =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (
    address.length > 254 ||
    !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}$/.test(address)
  )
    return fail();
  const identity = await mac("email:" + address);
  if (
    !(await rate("minute:" + identity, 1, 60)) ||
    !(await rate("hour:" + identity, 5, 3600)) ||
    !(await rate("site-hour", 15, 3600)) ||
    !(await rate("site-day", 80, 86400))
  )
    return fail(429);
  const code = String(
    crypto.getRandomValues(new Uint32Array(1))[0] % 1000000,
  ).padStart(6, "0");
  await sql(
    "INSERT INTO family_challenges VALUES(?,?,?,0,?)",
    hash,
    identity,
    await mac(browser + ":" + code),
    now + 600,
  ).run();
  const phrases = {
    zh: "登录验证码 · 10 分钟内有效。请在发起登录的浏览器中输入。切勿转发。如非本人操作，请忽略。",
    ja: "ログインコード · 10分間有効。手続きを始めたブラウザで入力してください。他人に教えないでください。心当たりがない場合は無視してください。",
    es: "Código de acceso · 10 min. Usa el mismo navegador. No compartas el código.",
    fr: "Code de connexion · 10 min. Utilisez le même navigateur. Ne le partagez pas.",
    de: "Anmeldecode · 10 Minuten gültig. Im selben Browser eingeben. Nicht weitergeben.",
    "pt-br":
      "Código de acesso · 10 minutos. Use o mesmo navegador. Não compartilhe.",
    ko: "로그인 코드 · 10분 동안 유효합니다. 같은 브라우저에서 입력하세요. 공유하지 마세요.",
    hi: "लॉगिन कोड · 10 मिनट मान्य। उसी ब्राउज़र में डालें। किसी को न बताएँ।",
    ru: "Код входа · 10 минут. Введите в том же браузере. Никому не сообщайте код.",
    ar: "رمز الدخول صالح لمدة 10 دقائق. استخدم المتصفح نفسه ولا تشارك الرمز.",
    he: "קוד כניסה תקף ל-10 דקות. השתמשו באותו דפדפן ואל תשתפו את הקוד.",
    en: "Sign-in code · Valid for 10 minutes in the same browser. Do not share. Ignore if not requested.",
  };
  const phrase = Object.hasOwn(phrases, body.lang)
    ? phrases[body.lang]
    : phrases.en;
  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    redirect: "manual",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "EduGameHQ <login@login.edugamehq.com>",
      to: [address],
      subject: "EduGameHQ · " + phrase.split(" · ")[0].slice(0, 48),
      text: "EduGameHQ: " + code + "\n\n" + phrase,
    }),
  });
  if (!sent.ok) {
    await sql("DELETE FROM family_challenges WHERE hash=?", hash).run();
    return fail(503);
  }
  return issued({ ok: true });
}
