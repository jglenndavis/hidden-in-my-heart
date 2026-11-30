import { LINES, STATIONS } from "./data.js";
import { NOTES } from "./notes.js";

const P = "himh1:";                       // storage prefix for this app
const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const dayNum = (s) => { const [y, m, d] = s.split("-").map(Number); return Math.round(new Date(y, m - 1, d) / 864e5); };
const store = {
  get(k, d) { try { const v = localStorage.getItem(P + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch {} },
};

/* ---------- state ---------- */
let S = store.get("state", null) || { stars: {}, box: {}, streak: { n: 0, last: null }, best: 0, unlockAll: false };
let TEXT = store.get("text", {});
const save = () => { store.set("state", S); paintStats(); };
const starsOf = (id) => S.stars[id] || 0;
const totalStars = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
const has = (s) => !!TEXT[s.id];
const learned = () => STATIONS.filter((s) => starsOf(s.id) > 0 && has(s));
const isOpen = (i) => has(STATIONS[i]) && (S.unlockAll || i === 0 || starsOf(STATIONS[i - 1].id) > 0);
const nextIndex = () => { const i = STATIONS.findIndex((s) => !starsOf(s.id)); return i < 0 || !has(STATIONS[i]) ? null : i; };
const INTERVALS = [1, 2, 4, 7, 14, 30, 60];
const due = () => learned().filter((s) => { const b = S.box[s.id]; return !b || dayNum(b.due) <= dayNum(today()); });

function streakStatus() {
  const { n, last } = S.streak;
  if (!last) return 0;
  const gap = dayNum(today()) - dayNum(last);
  return gap <= 1 ? n : 0;
}
function bumpStreak() {
  const t = today(), { n, last } = S.streak;
  if (last === t) return;
  S.streak = { n: last && dayNum(t) - dayNum(last) === 1 ? n + 1 : 1, last: t };
}
function schedule(id, ok) {
  const b = S.box[id] || { b: 0 };
  const lvl = ok ? Math.min(b.b + 1, INTERVALS.length - 1) : 0;
  const d = new Date(); d.setDate(d.getDate() + INTERVALS[lvl]);
  S.box[id] = { b: lvl, due: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` };
}
function paintStats() { $("#s-streak").textContent = streakStatus(); $("#s-stars").textContent = totalStars(); }

/* ---------- ESV text ---------- */
async function loadText() {
  if (STATIONS.every((s) => TEXT[s.id])) return true;
  try {
    const r = await fetch("/api/esv");
    const j = await r.json();
    if (!r.ok || !j.texts) throw new Error(j.error || "failed");
    TEXT = { ...TEXT, ...j.texts }; store.set("text", TEXT);
    return STATIONS.some(has) ? true : false;
  } catch (e) { return e.message === "missing_key" ? "key" : false; }
}

/* ---------- words ---------- */
const words = (id) => (TEXT[id] || "").split(" ").filter(Boolean);
const letterOf = (w) => { const m = w.normalize("NFD").match(/[a-z0-9]/i); return m ? m[0].toLowerCase() : null; };
const lettersOnly = (w) => w.replace(/[^a-z0-9’']/gi, "");

/* ---------- small effects ---------- */
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 1600); }
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = $("#confetti"), cols = ["#C8862E", "#E7B766", "#AD5A2E", "#F3E4C7", "#9C5A1E"];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement("i");
    c.style.left = Math.random() * 100 + "vw"; c.style.background = cols[i % cols.length];
    c.style.animationDelay = Math.random() * .5 + "s"; c.style.animationDuration = 1.4 + Math.random() + "s";
    box.append(c); setTimeout(() => c.remove(), 3200);
  }
}
function shake(el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
function buzz(ms = 30) { try { navigator.vibrate && navigator.vibrate(ms); } catch {} }
const heartsHTML = (h) => "♥".repeat(h) + `<i>${"♥".repeat(3 - h)}</i>`;
const starsHTML = (n) => "★".repeat(n) + `<i>${"★".repeat(3 - n)}</i>`;


/* ---------- In the Bible / Live It ---------- */
function notesHTML(id, open = false) {
  const n = NOTES[id]; if (!n) return "";
  return `<div class="notes">
    <details ${open ? "open" : ""}><summary>In the Bible</summary>
      <dl><dt>Who said it</dt><dd>${esc(n.who)}</dd><dt>To whom</dt><dd>${esc(n.to)}</dd>
      <dt>When</dt><dd>${esc(n.when)}</dd><dt>Why</dt><dd>${esc(n.why)}</dd></dl></details>
    <details ${open ? "open" : ""}><summary>Live It</summary><p>${esc(n.live)}</p></details></div>`;
}

/* ---------- home ---------- */
function home() {
  const done = learned().length, ni = nextIndex(), d = due().length;
  const nextBtn = ni === null
    ? (done < 77 && !STATIONS.every(has) ? `<p class="small">More stations are on the way. Keep your verses fresh with Daily Review!</p>` : `<button class="btn wide" data-go="review">Keep it fresh: review</button>`)
    : `<button class="btn wide" data-play="${ni}">${done ? "Continue" : "Start"}: Station ${ni + 1} · ${STATIONS[ni].ref}</button>`;
  let html = `
  <section class="hero">
    <h1>${done === 77 ? "All 77 hidden in your heart!" : "77 verses. One station at a time."}</h1>
    <p>“I have stored up your word in my heart…” — Psalm 119:11 <span class="esv">ESV</span></p>
    <div class="progress"><i style="width:${(done / 77) * 100}%"></i></div>
    <div class="small" style="margin-bottom:14px">${done} of 77 stations · ${totalStars()} of 231 stars</div>
    ${nextBtn}
  </section>
  <section class="modes">
    <button class="mode" data-go="review"><span class="ic">↻</span><b>Daily Review ${d ? `<span class="badge">${d}</span>` : ""}</b><span>${d ? "Verses ready to refresh" : done ? "All caught up" : "Unlocks after station 1"}</span></button>
    <button class="mode" data-go="rush"><span class="ic">⏱</span><b>Reference Rush</b><span>${S.best ? `Best: ${S.best}` : "60-second challenge"}</span></button>
  </section>
  <div class="track">`;
  LINES.forEach((line, li) => {
    const sts = STATIONS.filter((s) => s.line === li);
    const full = sts.every((s) => starsOf(s.id));
    html += `<div class="sign"><div class="small">Line ${li + 1} of 11</div><h2>${esc(line.name)}</h2><p>${esc(line.blurb)}</p>${full ? `<div class="done">✓ Line complete</div>` : ""}</div>`;
    html += `<div class="stops">` + sts.map((s) => {
      const i = s.n - 1, st = starsOf(s.id), open = isOpen(i);
      const cls = st ? "done" : open ? "open" + (i === ni ? " next" : "") : "locked";
      return `<div class="stop ${cls}">
        <button class="node" ${open ? `data-play="${i}"` : "disabled"} aria-label="Station ${s.n}, ${esc(s.ref)}${open ? "" : has(s) ? ", locked" : ", coming soon"}">${open ? s.n : "🔒"}</button>
        <div class="lbl"><b>${esc(s.ref)}</b><span class="st">${has(s) ? starsHTML(st) : "Coming soon"}</span></div></div>`;
    }).join("") + `</div>`;
  });
  html += `<div class="end"><div class="sunrise"></div><h2>Into His Light</h2><p class="verse" style="font-size:18px;margin:8px auto;max-width:420px">“Your word is a lamp to my feet and a light to my path.”</p><p class="small">Psalm 119:105 <span class="esv">ESV</span></p><p class="small" style="max-width:420px;margin:10px auto 0">The track doesn’t stop here. Every verse you hide in your heart is light for the road ahead, leading you toward the One who is the Light of the world.</p></div></div>
  <footer class="foot"><button class="linkbtn" data-go="about">About, ESV notice &amp; settings</button><br>A free app from <a href="https://straightpathdevotionals.org">Straight Path Devotionals</a></footer>`;
  app.innerHTML = html;
  scrollTo(0, 0);
}

/* ---------- a station: 5 steps ---------- */
// read → build (chunks) → fill (blanks) → recall (first letters) → which reference?
function station(i, opts = {}) {
  const s = STATIONS[i], W = words(s.id);
  const steps = opts.steps || ["read", "build", "fill", "recall", "ref"];
  const G = { s, W, steps, k: 0, hearts: 3, mistakes: 0, review: !!opts.review, onDone: opts.onDone };
  run(G);
}
function frame(G, inner) {
  const pct = (G.k / G.steps.length) * 100;
  app.innerHTML = `<div class="playtop"><button class="x" aria-label="Quit" data-quit>×</button>
    <div class="progress"><i style="width:${pct}%"></i></div><span class="hearts" aria-label="${G.hearts} hearts">${heartsHTML(G.hearts)}</span></div>${inner}`;
  $("[data-quit]").onclick = () => (G.review ? G.onDone(null) : home());
  scrollTo(0, 0);
}
function miss(G, el) {
  G.mistakes++; buzz(60); if (el) shake(el);
  if (G.hearts > 0) { G.hearts--; const h = $(".hearts"); if (h) h.innerHTML = heartsHTML(G.hearts); }
}
function next(G) { G.k++; run(G); }
function run(G) {
  if (G.k >= G.steps.length) return finish(G);
  ({ read, build, fill, recall, ref: whichRef })[G.steps[G.k]](G);
}

function read(G) {
  frame(G, `<div class="task">Step 1 · Read it</div><div class="ref">${esc(G.s.ref)} <span class="esv">ESV</span></div>
    <div class="card"><div class="verse big">${esc(TEXT[G.s.id])}</div></div>
    <p class="hint">Read it out loud twice. Notice the first few words: they unlock the rest.</p>
    ${notesHTML(G.s.id)}
    <div class="row">${"speechSynthesis" in window ? `<button class="btn ghost" id="listen">🔊 Listen</button>` : ""}<button class="btn" id="go">I’ve read it</button></div>`);
  $("#go").onclick = () => next(G);
  const l = $("#listen");
  if (l) l.onclick = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`${G.s.ref.replace("–", " through ")}. ${TEXT[G.s.id]}`); u.rate = .92; speechSynthesis.speak(u); };
}

function build(G) {
  const W = G.W, size = Math.max(2, Math.ceil(W.length / 7));
  const chunks = []; for (let i = 0; i < W.length; i += size) chunks.push(W.slice(i, i + size).join(" "));
  let at = 0;
  frame(G, `<div class="task">Step 2 · Build the verse</div><div class="ref">${esc(G.s.ref)} <span class="esv">ESV</span></div>
    <div class="card built" id="built"><span class="ph">Tap the pieces in order…</span></div>
    <div class="tiles">${shuffle(chunks.map((c, i) => [c, i])).map(([c, i]) => `<button class="tile" data-i="${i}">${esc(c)}</button>`).join("")}</div>`);
  const built = $("#built");
  app.querySelectorAll(".tile").forEach((b) => b.onclick = () => {
    // identical chunks are interchangeable
    if (chunks[+b.dataset.i] !== chunks[at]) return miss(G, b);
    if (at === 0) built.innerHTML = "";
    built.insertAdjacentHTML("beforeend", `<span class="got">${esc(chunks[at])} </span>`);
    b.classList.add("used"); at++; buzz(10);
    if (at === chunks.length) setTimeout(() => next(G), 650);
  });
}

function fill(G) {
  const W = G.W;
  const elig = W.map((w, i) => [w, i]).filter(([w]) => lettersOnly(w).length >= 3);
  const pick = new Set(sample(elig, Math.max(2, Math.round(elig.length * .4))).map(([, i]) => i));
  const order = [...pick].sort((a, b) => a - b);
  let at = 0;
  frame(G, `<div class="task">Step 3 · Fill the gaps</div><div class="ref">${esc(G.s.ref)} <span class="esv">ESV</span></div>
    <div class="card verse" id="v">${W.map((w, i) => pick.has(i) ? `<span class="blank" data-b="${i}">${esc(w)}</span>` : `<span class="w">${esc(w)}</span>`).join(" ")}</div>
    <div class="tiles">${shuffle(order).map((i) => `<button class="tile" data-i="${i}">${esc(lettersOnly(W[i]))}</button>`).join("")}</div>`);
  const mark = () => app.querySelectorAll(".blank").forEach((b) => b.classList.toggle("cur", +b.dataset.b === order[at]));
  mark();
  app.querySelectorAll(".tile").forEach((b) => b.onclick = () => {
    const want = order[at];
    if (lettersOnly(W[+b.dataset.i]).toLowerCase() !== lettersOnly(W[want]).toLowerCase()) return miss(G, b);
    const bl = $(`[data-b="${want}"]`); bl.outerHTML = `<span class="got">${esc(W[want])}</span>`;
    b.classList.add("used"); at++; buzz(10); mark();
    if (at === order.length) setTimeout(() => next(G), 700);
  });
}

function recall(G) {
  const W = G.W;
  let at = 0, wrongHere = 0;
  const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  frame(G, `<div class="task">Step ${G.review ? 1 : 4} · Say it from memory</div><div class="ref">${esc(G.s.ref)} <span class="esv">ESV</span></div>
    <p class="hint">Type the <b>first letter</b> of each word.</p>
    <div class="card verse" id="v">${W.map((w, i) => letterOf(w) ? `<span class="blank" data-b="${i}">${esc(w)}</span>` : `<span class="w" data-b="${i}">${esc(w)}</span>`).join(" ")}</div>
    <div class="kb">${KEYS.map((r, ri) => `<div class="kr">${[...r].map((c) => `<button data-k="${c}">${c.toUpperCase()}</button>`).join("")}${ri === 2 ? `<button class="hintkey" data-hint>Hint</button>` : ""}</div>`).join("")}</div>`);
  const skip = () => { while (at < W.length && !letterOf(W[at])) at++; };
  const mark = () => { skip(); app.querySelectorAll(".blank").forEach((b) => b.classList.toggle("cur", +b.dataset.b === at)); };
  const reveal = (cls) => {
    const el = $(`[data-b="${at}"]`); el.className = cls; el.removeAttribute("data-b"); at++; wrongHere = 0; mark();
    if (at >= W.length) { cleanup(); setTimeout(() => next(G), 700); }
  };
  const press = (c) => {
    if (at >= W.length) return;
    if (c === letterOf(W[at])) { buzz(8); return reveal("got"); }
    wrongHere++; miss(G, $("#v"));
    if (wrongHere >= 2) reveal("missed");
  };
  const onKey = (e) => { if (/^[a-z0-9]$/i.test(e.key)) press(e.key.toLowerCase()); };
  const cleanup = () => removeEventListener("keydown", onKey);
  addEventListener("keydown", onKey);
  $("[data-quit]").addEventListener("click", cleanup);
  app.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => press(b.dataset.k));
  $("[data-hint]").onclick = () => { miss(G); reveal("missed"); };
  mark();
}

function refChoices(s, pool) {
  const others = sample(pool.filter((x) => x.id !== s.id), 3);
  if (others.length < 3) others.push(...sample(STATIONS.filter((x) => x.id !== s.id && !others.includes(x)), 3 - others.length));
  return shuffle([s, ...others]);
}
function whichRef(G) {
  const W = G.W, opts = refChoices(G.s, STATIONS.filter((x) => x.line === G.s.line));
  frame(G, `<div class="task">Last step · Where is it found?</div>
    <div class="card"><div class="verse">${esc(W.slice(0, 14).join(" "))}${W.length > 14 ? "…" : ""}</div><div class="esvline">ESV</div></div>
    <div class="choices">${opts.map((o) => `<button class="choice" data-id="${o.id}">${esc(o.ref)}</button>`).join("")}</div>`);
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
    if (b.dataset.id === G.s.id) { b.classList.add("right"); buzz(10); setTimeout(() => next(G), 600); }
    else { b.classList.add("wrong"); b.disabled = true; miss(G, b); }
  });
}

function finish(G) {
  const stars = Math.max(1, G.hearts);
  if (G.review) return G.onDone(G.hearts >= 2);
  const first = !starsOf(G.s.id), prev = starsOf(G.s.id);
  S.stars[G.s.id] = Math.max(prev, stars);
  schedule(G.s.id, stars >= 2);
  bumpStreak(); save();
  const li = G.s.line, lineDone = STATIONS.filter((x) => x.line === li).every((x) => starsOf(x.id));
  const justFinishedLine = first && lineDone;
  confetti();
  const praise = ["Well done!", "Beautiful!", "It’s in there now!", "Keep going!"][stars] || "Well done!";
  const i = G.s.n - 1, more = i + 1 < 77;
  app.innerHTML = `<div class="result">
    <div class="small">Station ${G.s.n} of 77</div>
    <div class="bigstars">${starsHTML(stars)}</div>
    <h2>${justFinishedLine ? `${esc(LINES[li].name)} line complete!` : praise}</h2>
    <p class="small">${stars === 3 ? "Perfect run, no hearts lost." : stars === 2 ? "Just one slip. Try again for three stars?" : "You made it! Replay any time for more stars."}</p>
    <div class="card"><div class="ref">${esc(G.s.ref)} <span class="esv">ESV</span></div><div class="verse">${esc(TEXT[G.s.id])}</div></div>
    <div style="text-align:left">${notesHTML(G.s.id)}</div>
    <div class="row">${stars < 3 ? `<button class="btn ghost" data-play="${i}">Replay</button>` : `<button class="btn ghost" data-go="home">Map</button>`}
    ${more ? `<button class="btn" data-play="${i + 1}">Next station →</button>` : `<button class="btn" data-go="home">Finish</button>`}</div></div>`;
  if (justFinishedLine) setTimeout(confetti, 700);
}

/* ---------- daily review ---------- */
function review() {
  const list = sample(due(), 5);
  if (!learned().length) return notice("Finish your first station, then come back here to keep verses fresh.");
  if (!list.length) return notice("All caught up! Every verse you’ve learned is fresh. Come back tomorrow, or replay any station for more stars.");
  let k = 0, good = 0;
  const step = () => {
    if (k >= list.length) {
      bumpStreak(); save(); confetti();
      app.innerHTML = `<div class="result"><div class="bigstars">☀</div><h2>Review done!</h2>
        <p class="small">${good} of ${list.length} remembered well. The ones you missed will come back sooner.</p>
        <button class="btn wide" data-go="home">Back to the map</button></div>`;
      return;
    }
    station(STATIONS.indexOf(list[k]), { review: true, steps: ["recall", "ref"], onDone: (ok) => {
      if (ok === null) return home();
      schedule(list[k].id, ok); if (ok) good++; k++; save(); step();
    } });
  };
  step();
}
function notice(msg) {
  app.innerHTML = `<div class="notice"><p>${msg}</p><button class="btn" data-go="home">Back to the map</button></div>`;
}

/* ---------- reference rush ---------- */
function rush() {
  let pool = learned(); if (pool.length < 7) pool = STATIONS.slice(0, Math.max(7, nextIndex() || 7)).filter(has);
  if (pool.length < 2) return notice("Reference Rush opens once a few verses are ready.");
  app.innerHTML = `<div class="notice"><h2>Reference Rush</h2><p>60 seconds. See a verse, tap where it’s found.<br>Right answers +1. Wrong answers cost 3 seconds.</p>
    <p class="small">${S.best ? `Your best: ${S.best}` : "Set your first score!"}</p>
    <div class="row"><button class="btn ghost" data-go="home">Back</button><button class="btn" id="go">Go!</button></div></div>`;
  $("#go").onclick = () => {
    let score = 0, left = 60, last = null, over = false;
    const tick = setInterval(() => { left--; const t = $("#t"); if (t) t.textContent = Math.max(0, left); if (left <= 0) end(); }, 1000);
    const end = () => {
      if (over) return; over = true; clearInterval(tick);
      const best = score > S.best; if (best) { S.best = score; save(); confetti(); }
      app.innerHTML = `<div class="result"><div class="bigstars">${score}</div><h2>${best ? "New best!" : "Time!"}</h2>
        <p class="small">Best: ${S.best}</p><div class="row"><button class="btn ghost" data-go="home">Map</button><button class="btn" data-go="rush">Again</button></div></div>`;
    };
    const q = () => {
      if (over) return;
      let s; do { s = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && s === last); last = s;
      const W = words(s.id), start = W.length > 12 ? Math.floor(Math.random() * (W.length - 10)) : 0;
      app.innerHTML = `<div class="playtop"><button class="x" data-go="home" aria-label="Quit">×</button><span class="timer">⏱ <span id="t">${left}</span>s</span><span style="flex:1"></span><span class="timer">★ ${score}</span></div>
        <div class="card"><div class="verse">${start ? "…" : ""}${esc(W.slice(start, start + 12).join(" "))}${start + 12 < W.length ? "…" : ""}</div><div class="esvline">ESV</div></div>
        <div class="choices">${refChoices(s, pool.length >= 4 ? pool : STATIONS).map((o) => `<button class="choice" data-id="${o.id}">${esc(o.ref)}</button>`).join("")}</div>`;
      $("[data-go]").addEventListener("click", () => { over = true; clearInterval(tick); });
      app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
        if (b.dataset.id === s.id) { score++; b.classList.add("right"); buzz(10); setTimeout(q, 250); }
        else { b.classList.add("wrong"); b.disabled = true; left = Math.max(0, left - 3); buzz(60); if (left <= 0) end(); }
      });
    };
    q();
  };
}

/* ---------- about ---------- */
function about() {
  app.innerHTML = `<div class="about">
    <button class="linkbtn" data-go="home">← Back to the map</button>
    <h2>About Hidden in My Heart</h2>
    <p>Seventy-seven of the best-loved verses in Scripture, laid out like stations along a straight track. Each station walks you from reading a verse to saying it from memory, then Daily Review brings it back just before you’d forget it.</p>
    <p>Hidden in My Heart is free, from <a href="https://straightpathdevotionals.org">Straight Path Devotionals</a>, a 501(c)(3) nonprofit ministry. Your progress stays on this device. Share freely.</p>
    <p>It isn’t a replacement for the Bible: these verses are doorways. Read the chapters around them.</p>
    <h2>Scripture</h2>
    <p class="small">Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. Text provided by the <a href="https://api.esv.org/">ESV API</a>. Read more at <a href="https://www.esv.org/">ESV.org</a>.</p>
    <h2>Settings</h2>
    <p><label><input type="checkbox" id="ua" ${S.unlockAll ? "checked" : ""}> Unlock every station (skip ahead)</label></p>
    <p><button class="btn ghost" id="reset">Reset all progress</button></p>
  </div>`;
  $("#ua").onchange = (e) => { S.unlockAll = e.target.checked; save(); };
  $("#reset").onclick = () => { if (confirmReset()) { S = { stars: {}, box: {}, streak: { n: 0, last: null }, best: 0, unlockAll: false }; save(); home(); toast("Progress reset"); } };
}
let resetArmed = false;
function confirmReset() { // two taps instead of a browser dialog
  if (resetArmed) return true;
  resetArmed = true; $("#reset").textContent = "Tap again to erase everything"; setTimeout(() => { resetArmed = false; const r = $("#reset"); if (r) r.textContent = "Reset all progress"; }, 4000);
  return false;
}

/* ---------- routing ---------- */
document.addEventListener("click", (e) => {
  const p = e.target.closest("[data-play]"), g = e.target.closest("[data-go]");
  if (p) station(+p.dataset.play);
  else if (g) ({ home, review, rush, about })[g.dataset.go]();
});

(async function start() {
  paintStats();
  app.innerHTML = `<div class="notice"><p>Loading the verses…</p></div>`;
  const ok = await loadText();
  if (ok === true) return home();
  app.innerHTML = `<div class="notice"><p>${ok === "key"
    ? "The verse text isn’t connected yet. (Site owner: add the ESV_API_KEY setting in Netlify.)"
    : "The verses need an internet connection the first time. After that they’re saved on your device."}</p>
    <button class="btn" onclick="location.reload()">Try again</button></div>`;
})();

if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js"));
