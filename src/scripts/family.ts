import { profiles } from "../data/learning-profiles.js";
import { recentGameSlugs } from "../utils/recent-games";
import type { copyFor } from "../data/family";
const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;
const {
  t,
  catalog,
  recommendations,
  home,
  lang,
}: {
  t: ReturnType<typeof copyFor>;
  recommendations: [string,string][];
  catalog: [string, string, string, string | null][];
  home: string;
  lang: string;
} = JSON.parse(el("data").textContent!);
const games = new Map(
  catalog.map(([slug, title, image, url]) => [slug, { title, image, url }]),
);
const now = new Date();
const day =
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
// Rotate a playable, localized suggestion on the visitor's calendar day.
const todayPick = recommendations[day % recommendations.length];
if (todayPick) {
  const [slug, skill] = todayPick;
  const game = games.get(slug);
  const link = el("suggestion") as HTMLAnchorElement;
  if (game?.url) {
    link.href = game.url;
    link.querySelector("img")!.src = game.image;
    link.querySelector("strong")!.textContent = game.title;
    link.querySelector("span span")!.textContent = skill;
    link.hidden = false;
  }
}
const progressKey = "family.number.v1";
let round = 0,
  step = 0;
try {
  const p = JSON.parse(localStorage.getItem(progressKey) || "null");
  if (
    p?.day === day &&
    Number.isSafeInteger(p.round) &&
    p.round >= 0 &&
    Number.isInteger(p.step) &&
    p.step >= 0 &&
    p.step <= 3
  ) {
    round = p.round;
    step = p.step;
  }
} catch {
  /* The activity still works without storage. */
}
function puzzle() {
  const choices = el("choices");
  choices.replaceChildren();
  el("feedback").textContent = "";
  el("stars").textContent = "★".repeat(step) + "☆".repeat(3 - step);
  const option = (label: string, fn: () => void) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    choices.append(b);
  };
  function update() {
    if (new Date().toDateString() !== now.toDateString()) return location.reload();
    try {
      localStorage.setItem(progressKey, JSON.stringify({ day, round, step }));
    } catch {}
    input("numbers").checked = false;
    preview();
    puzzle();
    if (document.activeElement === document.body)
      choices.querySelector("button")?.focus({ preventScroll: true });
  }
  if (step === 3) {
    el("question").textContent = t.done;
    option(t.again, () => {
      round++;
      step = 0;
      update();
    });
    return;
  }
  const seed = (day * 17 + round * 29 + step * 19) >>> 0;
  const a = 2 + (seed % 8),
    b = 1 + (Math.floor(seed / 7) % 6);
  const answer = [a + b, a, b][step]!;
  el("question").textContent = [
    a + " + " + b + " = ?",
    a + b + " − " + b + " = ?",
    a + " + ? = " + (a + b),
  ][step]!;
  const shift = (Math.imul(seed, 2654435761) >>> 16) % 3;
  const numbers = [answer, answer - 1, answer + 1];
  for (let i = 0; i < 3; i++) {
    const n = numbers[(i + shift) % 3]!;
    option(String(n), () => {
      if (n !== answer) {
        el("feedback").textContent = t.retry;
        return;
      }
      step++;
      update();
    });
  }
}
puzzle();

let signedIn = false;
let pins: string[] = [];
type Entry = { day: number; practice: number; activities?: string[]; correct: number };
let reports: Entry[] = [];
const topics = profiles.map(p => p.slug);
const checks = topics.map((slug) => {
  const label = document.createElement("label"),
    option = document.createElement("input");
  option.type = "checkbox";
  option.autocomplete = "off";
  label.append(option, games.get(slug)?.title || slug);
  el("topics").append(label);
  return option;
});
function describe(r: Entry) {
  const date = new Date(r.day * 86400000).toLocaleDateString(lang, {
    timeZone: "UTC",
  });
  const names = topics
    .filter((slug, i) => i < 3 ? (r.practice & (1 << i)) : r.activities?.includes(slug))
    .map((s) => games.get(s)?.title || s);
  if (r.correct) names.push(t.score + " " + r.correct);
  return [date, ...names].join(" · ");
}
function preview() {
  const activities = topics.slice(3).filter((_, i) => checks[i+3]?.checked);
  const practice = checks.slice(0,3).reduce(
    (n, b, i) => (b.checked ? n + 2 ** i : n),
    0,
  );
  const total = Math.min(round * 3 + step, 9999);
  input("numbers").disabled = !total;
  el("total").textContent = t.score + " " + total;
  const correct = input("numbers").checked ? total : 0;
  const row = { day, practice, correct, activities };
  input("sync").disabled = !signedIn || !(practice || correct || activities.length);
  el("summary").textContent = practice || correct || activities.length ? describe(row) : "";
  el("notice").textContent = "";
  return row;
}
function journal() {
  el("learning").hidden = !signedIn;
  el("reports").replaceChildren();
  if (!signedIn) (el("practice") as HTMLFormElement).reset();
  preview();
  for (const r of reports) {
    const li = document.createElement("li"),
      remove = document.createElement("button");
    remove.className = "plain";
    remove.textContent = t.clearDay!;
    remove.onclick = () =>
      run(async () => {
        if (!confirm(t.clearDay + "?\n" + describe(r))) return;
        await api("learning", { day: r.day, confirm: true, remove: true });
        await refresh();
        if (signedIn) el("notice").textContent = t.updated!;
      });
    li.append(describe(r), remove);
    el("reports").append(li);
  }
}
el("practice").onchange = preview;
el("practice").onsubmit = (e) => {
  e.preventDefault();
  const record = preview(),
    today = new Date();
  if (!signedIn || !(record.practice || record.correct || record.activities.length)) return;
  if (today.toDateString() !== now.toDateString()) {
    location.reload();
    return;
  }
  run(async () => {
    await api("learning", { ...record, confirm: true });
    (el("practice") as HTMLFormElement).reset();
    await refresh();
    if (signedIn) el("notice").textContent = t.updated!;
  });
};
function list(id: string, slugs: string[]) {
  const container = el(id);
  container.replaceChildren();
  for (const slug of new Set(slugs)) {
    const game = games.get(slug);
    if (!game) continue;
    const card = document.createElement("div");
    const a = document.createElement("a");
    a.href = game.url || home + "games/" + encodeURIComponent(slug) + "/";
    if (game.image) {
      const img = document.createElement("img");
      img.alt = "";
      img.src = game.image;
      img.loading = "lazy";
      img.onerror = () => img.remove();
      a.append(img);
    }
    a.append(document.createTextNode(game.title));
    card.append(a);
    if (signedIn) {
      const b = document.createElement("button");
      const save = !pins.includes(slug);
      b.textContent = save ? t.save : t.unpin;
      b.onclick = () =>
        run(async () => {
          await api("pin", { slug, save });
          await refresh();
        });
      card.append(b);
    }
    container.append(card);
  }
  if (!container.children.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = t.empty + " ";
    const explore=document.createElement("a");
    explore.href=home+"#games";
    explore.textContent=t.explore;
    if(id!=="pins")p.append(explore);
    container.append(p);
  }
}
function render() {
  let favorites = [];
  try {
    favorites = JSON.parse(localStorage.getItem("favoriteGames") || "[]");
  } catch {}
  list("favorites", Array.isArray(favorites) ? favorites : []);
  list("recent", recentGameSlugs().filter((slug) => games.has(slug)).slice(0, 6));
  list("pins", pins);
  el("cloud").hidden = el("member").hidden = !signedIn;
  el("guest").hidden = signedIn || input("access").disabled;
  journal();
  el("account").textContent = signedIn ? t.pins : t.account;
}
render();
window.addEventListener("storage", render);
const message = el("message");
const access = el("access") as HTMLFieldSetElement;
async function api(op: string, body?: object) {
  if (location.protocol === "file:") throw Error("offline");
  const r = await fetch("/api/family/" + op, {
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : null,
    headers: body ? { "Content-Type": "application/json" } : {},
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok || !r.headers.get("content-type")?.includes("application/json"))
    throw Error(String(r.status));
  return await r.json();
}
let busy = false;
async function run(fn: () => Promise<void>) {
  if (busy) return;
  busy = true;
  message.textContent = "";
  try {
    await fn();
  } catch (e) {
    message.textContent =
      e instanceof Error && e.message === "429" ? t.limit : t.error;
  } finally {
    busy = false;
  }
}
async function refresh() {
  let state;
  try {
    state = await api("status");
  } catch {
    state = {};
  }
  signedIn = !!state.signedIn;
  pins = state.pins || [];
  reports = signedIn && Array.isArray(state.learning) ? state.learning : [];
  render();
  access.disabled = !(state.google || state.email);
  el("guest").hidden = signedIn || access.disabled;
  message.textContent = access.disabled ? t.unavailable : "";
  el("google").hidden = !access.disabled && !state.google;
  el("emailForm").hidden = !access.disabled && !state.email;
  if (signedIn || access.disabled) {
    el("verifyForm").hidden = true;
    input("adult").checked = false;
    input("email").value = input("code").value = "";
  }
  const toggle = () => {
    input("google").disabled = input("send").disabled = !input("adult").checked;
  };
  input("adult").onchange = toggle;
  toggle();
}
el("emailForm").onsubmit = (e) => {
  e.preventDefault();
  if (!input("adult").checked) return;
  run(async () => {
    await api("email", { adult: true, email: input("email").value, lang });
    el("verifyForm").hidden = false;
    input("code").focus();
  });
};
el("verifyForm").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await api("verify", { code: input("code").value });
    await refresh();
  });
};
el("google").onclick = () =>
  run(async () => {
    if (!input("adult").checked) return;
    const r = await api("google", { adult: true, lang });
    if (new URL(r.url).origin === "https://accounts.google.com")
      location.assign(r.url);
  });
el("logout").onclick = () =>
  run(async () => {
    await api("logout", {});
    await refresh();
  });
el("remove").onclick = () =>
  run(async () => {
    if (confirm(t.confirm)) {
      await api("delete", { confirm: true });
      await refresh();
    }
  });
window.addEventListener("pagehide", () => {
  signedIn = false;
  pins = [];
  reports = [];
  render();
  input("code").value = input("email").value = "";
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) refresh();
});
refresh().then(() => {
  if (location.search.includes("failed=1")) message.textContent = t.error;
});
