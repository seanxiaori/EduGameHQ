// Run against a local Astro server. Authentication endpoints are simulated.
import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.argv[2] || "http://127.0.0.1:4417";
if (new URL(origin).hostname !== "127.0.0.1")
  throw Error("Use a local test origin");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 800 } });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let active = false,
    member = false,
    pins = [];
  const posts = [];
  let learning = [];
  await p.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith("/api/family/")) return route.continue();
    if (!active) return route.fulfill({ status: 503, json: {} });
    const op = url.pathname.split("/").pop();
    if (req.method() === "POST") posts.push([op, req.postDataJSON()]);
    if (op === "verify") member = true;
    if (op === "learning")
      learning = req.postDataJSON().remove ? [] : [req.postDataJSON()];
    if (op === "pin")
      pins = req.postDataJSON().save ? [req.postDataJSON().slug] : [];
    if (op === "logout") member = false;
    return route.fulfill({
      json: {
        signedIn: member,
        learning: member ? learning : [],
        email: true,
        google: true,
        pins: member ? pins : [],
      },
    });
  });
  await p.addInitScript(() => {
    localStorage.setItem(
      "gamePlayHistory",
      JSON.stringify({ "tideport-locks": { timestamp: 1 } }),
    );
    localStorage.setItem(
      "favoriteGames",
      JSON.stringify(["mathtrainer", "star-shell-abacus", "bad-data"]),
    );
  });
  for (const lang of [
    "en",
    "zh",
    "ja",
    "es",
    "fr",
    "de",
    "pt-br",
    "ko",
    "ru",
    "ar",
    "hi",
    "he",
  ]) {
    const home = lang === "en" ? "/" : "/" + lang + "/";
    const html = await (await p.request.get(origin + home)).text();
    assert.ok(
      html.includes('href="' + home + 'family/#account"'),
      lang + " missing home entry",
    );
    await p.goto(origin + home + "family/");
    await p.waitForSelector("#choices button");
    assert.equal(
      await p.locator("#recent a").getAttribute("href"),
      home + "games/tideport-locks/",
    );
    assert.equal(await p.locator("#favorites a").count(), 1);
    assert.ok(await p.locator("#send").isDisabled());
    const account = p.locator("aside:has(#account)");
    assert.match(await account.locator("#guest").textContent(), /EduGameHQ/);
    assert.doesNotMatch(await account.textContent(), /Resend|Cloudflare/i);
    await account.locator("summary").click();
    assert.match(await account.locator("details").innerText(), /30/);
    const policy = await account.locator(".account-privacy a").getAttribute("href");
    assert.equal(policy, (lang === "pt-br" ? "/" : home) + "privacy-policy/#introduction");
    const response = await p.request.get(origin + policy);
    assert.ok(response.ok(), lang + " privacy link");
    const policyHtml = await response.text();
    assert.match(policyHtml, /id="introduction"/);
    assert.match(policyHtml, /Resend/);
    assert.match(policyHtml, /Cloudflare/);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      320,
      lang + " overflow",
    );
    assert.equal(
      await p.locator("html").getAttribute("dir"),
      ["ar", "he"].includes(lang) ? "rtl" : "ltr",
    );
  }
  await p.setViewportSize({ width: 1100, height: 840 });
  await p.goto(origin + "/zh/family/");
  await p.waitForSelector("#choices button");
  for (let i = 0; i < 3; i++) {
    const q = await p.locator("#question").innerText();
    const [a, b] = q.match(/\d+/g).map(Number);
    const expected = [a + b, a - b, b - a][i];
    if (i === 0) {
      await p
        .locator("#choices")
        .getByText(String(expected + 1), { exact: true })
        .click();
      assert.ok(await p.locator("#feedback").innerText());
    }
    await p
      .locator("#choices")
      .getByText(String(expected), { exact: true })
      .click();
  }
  await p.reload();
  await p.getByText("再玩一轮").click();
  assert.equal(await p.locator("#stars").innerText(), "☆☆☆");
  active = true;
  await p.reload();
  await p.waitForSelector("#google img");
  assert.ok(await p.locator("#google img").evaluate(img => img.naturalWidth > 0));
  assert.ok(await p.isDisabled("#google"));
  await p.check("#adult");
  assert.ok(await p.isEnabled("#google"));
  await p.fill("#email", "parent@example.test");
  await p.click("#send");
  await p.fill("#code", "000000");
  await p.locator("#verifyForm button").click();
  await p.waitForSelector("#logout");
  assert.deepEqual(
    posts.map(([op]) => op),
    ["email", "verify"],
  );
  await p.locator("#favorites button").click();
  await p.waitForSelector("#pins a");
  assert.deepEqual(pins, ["star-shell-abacus"]);
  assert.equal(await p.isDisabled("#sync"), true);
  await p.locator("#topics input").nth(1).check();
  await p.locator("#topics input").nth(8).check();
  assert.equal(learning.length, 0);
  await p.click("#sync");
  await p.waitForSelector("#reports li");
  assert.equal(learning[0].practice, 2);
  assert.deepEqual(learning[0].activities, ["valley-mail-bridge"]);
  assert.equal(learning[0].correct, 0);
  await p.reload();
  await p.waitForSelector("#reports li");
  assert.equal(await p.isDisabled("#sync"), true);
  p.once("dialog", (d) => d.accept());
  await p.click("#reports button");
  await p.waitForSelector("#reports li", { state: "detached" });
  assert.equal(learning.length, 0);
  await p.click("#logout");
  await p.waitForSelector("#adult");
  assert.equal(await p.locator("#pins a").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: 12 home links, account notices and policies, 320px, RTL, guest, math and reload, simulated sign-in, explicit pin, sign-out",
  );
} finally {
  await browser.close();
}
