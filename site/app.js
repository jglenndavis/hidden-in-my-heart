// Straight Path Memory — built on the Scripture Memory engine (Paths Made Straight).
import { LINES, STATIONS } from "./data.js";
import { NOTES } from "./notes.js";

const P = "himh:";
const SECN = {}; LINES.forEach((l) => (SECN[l.id] = l.name));
let ITEMS = [], BY = {};
const LINK = "https://straightpathdevotionals.org";

/* ---------- storage ---------- */
const mem = {};
function lsGet(k, d) { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } }
function lsSet(k, v) { mem[k] = v; try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} }
let ST = lsGet("items", {});      // id -> {box, due, learned, seen, best, last}
let DAYS = lsGet("days", {});     // 'YYYY-MM-DD' -> count
let PREFS = lsGet("prefs", { size: "m", rate: 0.9 });
function save() { lsSet("items", ST); lsSet("days", DAYS); lsSet("prefs", PREFS); }

/* ---------- helpers ---------- */
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function dayNum(d) { d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
function dayKey(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
const TODAY = dayNum();
function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function norm(w) { return String(w).toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9]/g, ""); }
function tokens(text) { return text.replace(/—/g, " — ").replace(/\s+/g, " ").trim().split(" ").map((w) => ({ t: w, n: norm(w) })); }
function plain(t) { return t.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ""); }
function chunkify(text) {
  const toks = text.replace(/—/g, "— ").split(/\s+/).filter(Boolean), out = []; let cur = [];
  toks.forEach((w) => { cur.push(w); if (/[,;:.!?—][”’"']?$/.test(w)) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur);
  for (let i = 0; i < out.length; i++) if (out[i].length < 3 && out.length > 1) { if (i + 1 < out.length) { out[i + 1] = out[i].concat(out[i + 1]); out.splice(i, 1); i--; } else { out[i - 1] = out[i - 1].concat(out[i]); out.splice(i, 1); } }
  return out.map((c) => c.join(" "));
}
function wordCount(t) { return tokens(t).filter((x) => x.n).length; }
function status(id) {
  const s = ST[id]; if (!s) return { k: "new", t: "New" };
  if (s.box >= 6) return { k: "done", t: "Memorized" };
  if (s.box >= 4) return { k: "strong", t: "Strong" };
  return { k: "learning", t: "Learning" };
}
const INTERVAL = [0, 1, 2, 4, 7, 14, 30];
function dueItems() { return Object.keys(ST).filter((id) => BY[id] && ST[id].learned && ST[id].due <= TODAY).sort((a, b) => ST[a].due - ST[b].due); }
function recordResult(id, score) {
  const s = ST[id]; if (!s) return;
  s.seen = (s.seen || 0) + 1; s.best = Math.max(s.best || 0, score); s.last = TODAY;
  if (score >= 0.9) s.box = Math.min(6, (s.box || 1) + 1);
  else if (score >= 0.6) s.box = Math.max(1, s.box || 1);
  else s.box = Math.max(1, (s.box || 1) - 1);
  const days = score >= 0.9 ? INTERVAL[s.box] : (score >= 0.6 ? Math.min(2, INTERVAL[s.box]) : 1);
  s.due = TODAY + Math.max(1, days);
  DAYS[dayKey(TODAY)] = (DAYS[dayKey(TODAY)] || 0) + 1;
  save();
}
function addItem(id) { if (!ST[id]) { ST[id] = { box: 0, due: TODAY, learned: false, seen: 0, best: 0, last: 0 }; save(); } }
function dueText(id) {
  const s = ST[id]; if (!s || !s.learned) return s ? "Not learned yet" : "";
  const d = s.due - TODAY; return d <= 0 ? "Ready to review" : (d === 1 ? "Review tomorrow" : "Review in " + d + " days");
}
const ESV = '<span class="esv">ESV</span>';

/* ---------- icons ---------- */
function ic(d) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; }
const ICON = {
  left: ic('<path d="M15 5l-7 7 7 7"/>'), right: ic('<path d="M9 5l7 7-7 7"/>'),
  phones: ic('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.5"/><rect x="16.5" y="14" width="4" height="6" rx="1.5"/>'),
  copy: ic('<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M5 15V5.5A1.5 1.5 0 0 1 6.5 4H15"/>'),
  share: ic('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>'),
};

/* ---------- toast, prefs ---------- */
const toastEl = document.getElementById("toast"); let toastT;
function toast(m) { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 2000); }
function applyPrefs() { document.documentElement.style.setProperty("--scale", { s: 0.92, m: 1, l: 1.15 }[PREFS.size] || 1); }
applyPrefs();

/* ---------- speech ---------- */
let canSpeak = false; try { canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window; } catch (e) {}
function spokenRef(ref) { return ref.replace(/^1 /, "First ").replace(/^2 /, "Second ").replace(/(\d+):(\d[^]*)$/, (m, ch, vs) => ch + ", verse" + (/[–,]/.test(vs) ? "s " : " ") + vs.replace(/–/g, " through ")); }
function hear(id) {
  if (!canSpeak) { toast("Listening is not available in this browser"); return; }
  const it = BY[id]; try { speechSynthesis.cancel(); } catch (e) {}
  const txt = spokenRef(it.ref) + ". " + it.text.replace(/[“”"]/g, "").replace(/[‘’]/g, "'").replace(/—/g, ", ");
  const u = new SpeechSynthesisUtterance(txt); u.rate = PREFS.rate || 0.9; u.lang = "en-US";
  try { const vs = speechSynthesis.getVoices().filter((v) => /en[-_]US/i.test(v.lang)); const nice = vs.filter((v) => /premium|enhanced|natural|siri|samantha|ava|allison|google us/i.test(v.name))[0] || vs[0]; if (nice) u.voice = nice; } catch (e) {}
  try { speechSynthesis.speak(u); } catch (e) {}
}

/* ---------- router ---------- */
const VIEWS = {}, ROOT = { today: "home", verses: "library", progress: "progress", about: "about" };
let tab = "today", stack = [{ v: "home" }];
const mainEl = document.getElementById("main");
function cur() { return stack[stack.length - 1]; }
function go(v, p) { cur().scroll = window.scrollY; stack.push(Object.assign({ v }, p || {})); render(); window.scrollTo(0, 0); }
function swap(v, p) { stack[stack.length - 1] = Object.assign({ v }, p || {}); render(); window.scrollTo(0, 0); }
function back() { if (stack.length > 1) { stack.pop(); render(); window.scrollTo(0, cur().scroll || 0); } }
function setTab(n) { tab = n; stack = [{ v: ROOT[n] }]; render(); window.scrollTo(0, 0); }
function topbar(t) { return '<header class="topbar"><button class="back" data-act="back">' + ICON.left + "<span>Back</span></button><span class=\"topbar-title\">" + esc(t) + "</span></header>"; }
function pageHead(eb, t, l) { return '<header class="page-head"><p class="eyebrow">' + esc(eb) + "</p><h1>" + esc(t) + "</h1>" + (l ? '<p class="lede">' + esc(l) + "</p>" : "") + "</header>"; }
function render() {
  const c = cur(); mainEl.innerHTML = VIEWS[c.v](c);
  document.querySelectorAll(".tab").forEach((t) => { if (t.dataset.tab === tab) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
  mainEl.querySelectorAll("[data-w]").forEach((b) => (b.style.width = b.getAttribute("data-w") + "%"));
}

/* ---------- shared pieces ---------- */
function itemRow(it, blurb) {
  const s = status(it.id);
  return '<li><button class="row" data-act="verse" data-id="' + it.id + '"><span class="num' + (s.k === "done" ? " done" : "") + '">' + it.n + '</span><span class="row-main"><span class="row-ref">' + esc(it.ref) + '<span class="pill ' + s.k + '">' + s.t + "</span></span>" +
    (blurb ? '<span class="row-blurb">' + esc(blurb) + "</span>" : '<span class="row-ex">' + esc(it.text) + "</span>") + "</span>" + ICON.right + "</button></li>";
}
function weekDots() {
  let h = '<div class="week">';
  for (let k = 6; k >= 0; k--) { const n = TODAY - k, on = DAYS[dayKey(n)] > 0, d = new Date(n * 864e5); h += '<div class="' + (on ? "on" : "") + '"><b></b>' + ["S", "M", "T", "W", "T", "F", "S"][d.getUTCDay()] + "</div>"; }
  return h + "</div>";
}
function nextUp(n) { return ITEMS.filter((i) => !ST[i.id]).slice(0, n); }
function notesHTML(id) {
  const n = NOTES[id]; if (!n) return "";
  return '<div class="notes"><details><summary>In the Bible</summary><dl><dt>Who said it</dt><dd>' + esc(n.who) + "</dd><dt>To whom</dt><dd>" + esc(n.to) + "</dd><dt>When</dt><dd>" + esc(n.when) + "</dd><dt>Why</dt><dd>" + esc(n.why) + '</dd></dl></details><details><summary>Live It</summary><p>' + esc(n.live) + "</p></details></div>";
}
function lightCard() {
  const done = ITEMS.filter((i) => status(i.id).k === "done").length;
  return '<div class="light"><div class="sun"></div><h2>' + (done === ITEMS.length ? "All 77 memorized" : "Into His Light") + '</h2><p>“Your word is a lamp to my feet and a light to my path.”</p><p class="small" style="margin-top:.3rem">Psalm 119:105 ' + ESV + "</p><p>The path doesn’t end with the last verse. Every word you hide in your heart is light for the road ahead, leading you toward the One who is the Light of the world.</p></div>";
}

/* ---------- views ---------- */
VIEWS.home = function () {
  const due = dueItems(), learning = Object.keys(ST).filter((id) => BY[id]);
  let h = '<section class="hero"><div class="hero-in"><div class="brand"><img src="icons/mark.png" alt=""><span class="eyebrow" style="color:#fff">Straight Path Devotionals</span></div><h1>Straight Path Memory</h1><div class="rule"></div><p class="sub">Memorize 77 of the Bible’s best-loved verses, one at a time.</p><p class="v">“I have stored up your word in my heart, that I might not sin against you.”<b>Psalm 119:11 · ESV</b></p></div></section>';
  h += '<div class="how3"><div><b>1</b><span>Learn it</span><small>5 short steps</small></div><div><b>2</b><span>Practice it</span><small>4 memory games</small></div><div><b>3</b><span>Keep it</span><small>Quick daily review</small></div></div>';
  if (due.length) h += '<div class="card" style="margin-top:1rem"><h2>' + due.length + (due.length === 1 ? " verse is" : " verses are") + ' ready to review</h2><p class="small">A few minutes is plenty. Go at your own pace.</p><div class="cta" style="margin:.3rem 0 0"><button class="btn" data-act="session">Start today’s practice</button></div></div>';
  else if (!learning.length) { const f = nextUp(1)[0]; h += '<div class="card start" style="margin-top:1rem"><h2>Memorize your first verse</h2><p class="small">It takes about five minutes. Start with ' + esc(f.ref) + ', or pick any verse in the Verses tab.</p><div class="cta" style="margin:.3rem 0 0"><button class="btn" data-act="learn" data-id="' + f.id + '">Start memorizing ' + esc(f.ref) + '</button></div></div>'; }
  else { const f = nextUp(1)[0]; h += '<div class="card" style="margin-top:1rem"><h2>You’re all caught up</h2><p class="small">Rest is part of learning. Come back tomorrow, or memorize something new.</p>' + (f ? '<div class="cta" style="margin:.3rem 0 0"><button class="btn" data-act="learn" data-id="' + f.id + '">Memorize ' + esc(f.ref) + ' next</button></div>' : '') + '</div>'; }
  const st = nextUp(3);
  if (st.length) h += '<h2 class="h2">' + (learning.length ? "Next verses to memorize" : "Good verses to begin with") + '</h2><ul class="rows">' + st.map((i) => itemRow(i)).join("") + "</ul>";
  if (learning.length) h += '<h2 class="h2">Your verses</h2><ul class="rows">' + learning.map((id) => BY[id]).sort((a, b) => a.n - b.n).map((it) => itemRow(it, dueText(it.id))).join("") + "</ul>";
  h += '<h2 class="h2">This week</h2><div class="card">' + weekDots() + '<p class="small">No streaks to protect. Any practice on any day counts.</p></div>';
  return h;
};
let FILTER = "all", QUERY = "";
VIEWS.library = function () {
  let h = pageHead("77 verses to memorize", "Verses", "Eleven themes, seven verses each. Pick any verse to start memorizing it.");
  h += '<input class="search" id="q" type="search" placeholder="Search by word or reference" value="' + esc(QUERY) + '" aria-label="Search verses">';
  h += '<div class="chips">' + [["all", "All"], ["mine", "My verses"], ["short", "Short"], ["done", "Memorized"]].map((f) => '<button class="chip" data-act="filter" data-f="' + f[0] + '" aria-pressed="' + (FILTER === f[0]) + '">' + f[1] + "</button>").join("") + "</div>";
  return h + '<div id="lib">' + libList() + "</div>";
};
function libList() {
  const q = QUERY.trim().toLowerCase(); let h = "";
  LINES.forEach((s, li) => {
    const its = ITEMS.filter((i) => {
      if (i.sec !== s.id) return false;
      if (FILTER === "mine" && !ST[i.id]) return false;
      if (FILTER === "short" && wordCount(i.text) > 22) return false;
      if (FILTER === "done" && !(ST[i.id] && ST[i.id].box >= 6)) return false;
      if (q && (i.ref + " " + i.text).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (its.length) h += '<div class="sec-head"><h2 class="h2">' + esc(s.name) + '</h2><span class="small">Line ' + (li + 1) + "</span></div>" + '<ul class="rows">' + its.map((i) => itemRow(i)).join("") + "</ul>";
  });
  if (!h) return '<p class="empty">Nothing matches. ' + (FILTER === "mine" ? "Open a verse and tap “Add to my verses.”" : "Try a different word.") + "</p>";
  return h + (FILTER === "all" && !q ? lightCard() : "");
}
VIEWS.verse = function (c) {
  const it = BY[c.id], s = status(c.id), mine = !!ST[c.id], i = ITEMS.indexOf(it);
  let h = topbar(it.ref) + '<header class="page-head"><p class="eyebrow">Verse ' + it.n + " of 77 · " + esc(SECN[it.sec]) + "</p><h1>" + esc(it.ref) + '</h1><p><span class="pill ' + s.k + '">' + s.t + '</span> <span class="small">' + wordCount(it.text) + " words" + (mine && dueText(c.id) ? " · " + dueText(c.id) : "") + "</span></p></header>";
  h += '<blockquote class="scripture">' + esc(it.text) + ESV + "</blockquote>";
  h += '<div class="tools">' + (canSpeak ? '<button class="tool" data-act="hear" data-id="' + c.id + '">' + ICON.phones + "Hear it</button>" : "") + '<button class="tool" data-act="copy" data-id="' + c.id + '">' + ICON.copy + "Copy</button>" + (mine ? '<button class="tool" data-act="remove" data-id="' + c.id + '">Remove from my verses</button>' : '<button class="tool" data-act="add" data-id="' + c.id + '">Add to my verses</button>') + "</div>";
  h += notesHTML(c.id);
  const learned = mine && ST[c.id].learned;
  h += '<div class="cta"><button class="btn" data-act="learn" data-id="' + c.id + '">' + (learned ? "Memorize it again, step by step" : "Memorize this verse") + "</button></div>";
  h += '<h2 class="h2">Memory games</h2><div class="modes">' +
    '<button class="mode" data-act="drill" data-mode="fill" data-id="' + c.id + '"><b>Fill the blanks</b><span>Tap the missing words.</span></button>' +
    '<button class="mode" data-act="drill" data-mode="order" data-id="' + c.id + '"><b>Put it in order</b><span>Tap the pieces in the right order.</span></button>' +
    '<button class="mode" data-act="drill" data-mode="letters" data-id="' + c.id + '"><b>First letters</b><span>Say it aloud with hints.</span></button>' +
    '<button class="mode" data-act="drill" data-mode="type" data-id="' + c.id + '"><b>Type it</b><span>Write it from memory.</span></button></div>';
  if (!mine) h += '<p class="small" style="margin-top:.8rem">Add this verse to your list to have it come back for review at the right time.</p>';
  const prev = ITEMS[i - 1], next = ITEMS[i + 1];
  h += '<div class="pager">' + (prev ? '<button class="btn ghost small" data-act="goto" data-id="' + prev.id + '">← ' + esc(prev.ref) + "</button>" : "<span></span>") + (next ? '<button class="btn ghost small" data-act="goto" data-id="' + next.id + '">' + esc(next.ref) + " →</button>" : "") + "</div>";
  return h;
};

/* ---------- drills ---------- */
let D = null, L = null, SESS = null;
function newDrill(mode, id, ctx, opt) {
  opt = opt || {};
  const it = BY[id], toks = tokens(it.text), d = { mode, id, ctx, toks, misses: 0, done: false, score: 0, opt, seed: id + ":" + mode + ":" + Math.floor(Math.random() * 1e6) };
  const r = rng(d.seed);
  if (mode === "fill") {
    const idx = []; toks.forEach((t, i) => { if (t.n.length) idx.push(i); });
    const count = Math.max(1, Math.min(opt.max || 16, Math.round(idx.length * (opt.pct || 0.5))));
    d.hidden = shuffle(idx, r).slice(0, count).sort((a, b) => a - b);
    d.filled = {}; d.active = d.hidden[0];
    d.bank = shuffle(d.hidden.map((i) => ({ i, n: toks[i].n, t: plain(toks[i].t), used: false })), r);
  } else if (mode === "order") {
    d.chunks = chunkify(it.text); if (d.chunks.length < 2) d.chunks = it.text.split(" ").reduce((a, w, i) => { if (i % 3 === 0) a.push([]); a[a.length - 1].push(w); return a; }, []).map((x) => x.join(" "));
    const order = d.chunks.map((_, i) => i); let sh = shuffle(order, r), tries = 0;
    while (sh.join() === order.join() && tries++ < 5) sh = shuffle(order, r);
    d.shuf = sh; d.picked = [];
  } else if (mode === "letters") { d.revealed = false; }
  return d;
}
function finishDrill(score) {
  D.done = true; D.score = score;
  if (D.ctx === "session" || (D.ctx === "solo" && ST[D.id] && ST[D.id].learned)) recordResult(D.id, score);
  else if (D.ctx === "solo") { DAYS[dayKey(TODAY)] = (DAYS[dayKey(TODAY)] || 0) + 1; save(); }
  if (SESS && D.ctx === "session") SESS.res.push({ id: D.id, score });
}
function resultBox(score) {
  const p = Math.round(score * 100), k = score >= 0.9 ? "good" : (score >= 0.6 ? "ok" : "bad");
  const msg = score >= 0.9 ? "Wonderful." : (score >= 0.6 ? "Good work." : "Keep going. This is how it sticks.");
  const sub = score >= 0.9 ? "You have this one." : (score >= 0.6 ? "Close. A little more practice and it will be yours." : "It is fine to look at the verse again and try once more.");
  return '<div class="res ' + k + '" role="status"><h2>' + msg + " " + p + "%</h2><p>" + sub + "</p></div>";
}
function drillBody() {
  const d = D, it = BY[d.id]; let h = "";
  if (d.mode === "fill") {
    h += '<p class="small">Tap a blank to choose it, then tap the word that belongs there.</p><div class="verse-line">';
    d.toks.forEach((t, i) => {
      if (d.hidden.indexOf(i) >= 0) {
        const f = d.filled[i], w = Math.max(2.4, t.n.length * 0.62);
        h += '<button class="blank' + (f ? " filled" : "") + (!d.done && d.active === i ? " active" : "") + '" style="min-width:' + w + 'rem" data-act="slot" data-i="' + i + '" aria-label="blank ' + (d.hidden.indexOf(i) + 1) + '">' + (f ? esc(plain(t.t)) : "&nbsp;") + "</button>" + (/[^A-Za-z0-9]$/.test(t.t) ? esc(t.t.replace(/^[A-Za-z0-9’']+/, "")) : "") + " ";
      } else h += '<span class="w">' + esc(t.t) + "</span> ";
    });
    h += "</div>";
    if (!d.done) {
      h += '<div class="bank">' + d.bank.map((b, k) => '<button class="wc" data-act="pick" data-k="' + k + '"' + (b.used ? " disabled" : "") + ">" + esc(b.t) + "</button>").join("") + "</div>";
      h += '<div class="cta"><button class="btn ghost small" data-act="hint">Show me this word</button></div>';
    }
  } else if (d.mode === "order") {
    h += '<p class="small">Tap the pieces in the order they belong. The verse builds below.</p><div class="answer" aria-live="polite">' + (d.picked.length ? esc(d.picked.map((i) => d.chunks[i]).join(" ")) : '<span class="small">Your verse appears here…</span>') + "</div>";
    if (!d.done) {
      h += '<div class="tiles">' + d.shuf.map((i) => d.picked.indexOf(i) >= 0 ? "" : '<button class="tile" data-act="tile" data-i="' + i + '">' + esc(d.chunks[i]) + "</button>").join("") + "</div>";
      if (d.picked.length) h += '<div class="cta"><button class="btn ghost small" data-act="undo">Undo last piece</button></div>';
    }
  } else if (d.mode === "letters") {
    if (!d.revealed) {
      h += '<p class="small">Say the verse out loud, using the first letters to help. Then check yourself.</p><p class="letters">' + d.toks.map((t) => t.n.length ? esc(t.t.charAt(0) === "“" || t.t.charAt(0) === "‘" ? t.t.slice(0, 2) : t.t.charAt(0)) + '<span style="opacity:.35">' + "·".repeat(Math.min(3, Math.max(0, t.n.length - 1))) + "</span>" + esc(t.t.replace(/[A-Za-z0-9’']+/, "").replace(/^.*?([,.;:!?”’]+)$/, "$1").replace(/^[^,.;:!?”’]*$/, "")) : esc(t.t)).join(" ") + '</p><div class="cta"><button class="btn" data-act="reveal">Check myself</button></div>';
    } else {
      h += '<blockquote class="scripture">' + esc(it.text) + ESV + "</blockquote>";
      if (!d.done) h += '<p>How did you do?</p><div class="cta"><button class="btn" data-act="rate" data-s="1">Got it</button><button class="btn ghost" data-act="rate" data-s="0.7">Almost</button><button class="btn ghost" data-act="rate" data-s="0.3">Not yet</button></div>';
    }
  } else if (d.mode === "type") {
    if (!d.done) {
      h += '<p class="small">Type the verse from memory. Capital letters and punctuation do not matter.</p><textarea class="ta" id="ta" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type the verse from memory" placeholder="Type here…"></textarea><div class="cta"><button class="btn" data-act="check">Check</button><button class="btn ghost" data-act="peek">I need a hint</button></div>' + (d.peek ? '<p class="letters" style="font-size:1.1rem">' + esc(d.toks.slice(0, 5).map((t) => t.t).join(" ")) + " …</p>" : "");
    } else h += '<div class="diff">' + d.diffHtml + '</div><p class="small" style="margin-top:.5rem">' + (d.extra ? "You also typed: " + esc(d.extra) : "") + "</p>";
  }
  if (d.done) h += resultBox(d.score) + (d.mode !== "type" && d.mode !== "letters" ? '<blockquote class="scripture">' + esc(it.text) + ESV + "</blockquote>" : "");
  return h;
}
function lcsCheck(expected, typed) {
  const n = expected.length, m = typed.length, dp = []; let i, j;
  for (i = 0; i <= n; i++) { dp[i] = []; for (j = 0; j <= m; j++) dp[i][j] = 0; }
  for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) dp[i][j] = expected[i - 1].n === typed[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const hit = {}, usedT = {}; i = n; j = m;
  while (i > 0 && j > 0) { if (expected[i - 1].n === typed[j - 1]) { hit[i - 1] = true; usedT[j - 1] = true; i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
  return { hit, usedT, lcs: dp[n][m] };
}
function doCheck() {
  const ta = document.getElementById("ta"), raw = ta ? ta.value : "";
  const typed = raw.replace(/—/g, " ").split(/\s+/).map(norm).filter(Boolean);
  const exp = D.toks.filter((t) => t.n.length);
  const r = lcsCheck(exp, typed);
  const score = typed.length ? r.lcs / Math.max(exp.length, typed.length) : 0;
  let wi = 0; const html = D.toks.map((t) => { if (!t.n.length) return esc(t.t); const ok = r.hit[wi++]; return '<span class="' + (ok ? "ok" : "miss") + '">' + esc(t.t) + "</span>"; }).join(" ");
  const extra = raw.replace(/—/g, " ").split(/\s+/).filter((w, k) => norm(w) && !r.usedT[k]);
  D.diffHtml = html; D.extra = extra.slice(0, 12).join(" ");
  finishDrill(score);
}
VIEWS.drill = function () {
  const it = BY[D.id], name = { fill: "Fill the blanks", order: "Put it in order", letters: "First letters", type: "Type it" }[D.mode];
  let h = topbar(name) + '<header class="page-head"><p class="eyebrow">' + (D.ctx === "session" ? "Practice · " + (SESS.i + 1) + " of " + SESS.q.length : name) + "</p><h1>" + esc(it.ref) + '</h1></header><div id="drill">' + drillBody() + "</div>";
  if (D.done) {
    if (D.ctx === "session") h += '<div class="cta">' + (SESS.i < SESS.q.length - 1 ? '<button class="btn" data-act="sess-next">Next verse</button>' : '<button class="btn" data-act="sess-end">Finish</button>') + '<button class="btn ghost" data-act="again">Try this one again</button></div>';
    else h += '<div class="cta"><button class="btn" data-act="again">Practice again</button><button class="btn ghost" data-act="back">Done</button></div>';
  } else if (D.ctx !== "learn") h += '<div class="cta"><button class="btn ghost small" data-act="switch">Try a different way</button></div>';
  return h;
};
function modeFor(id) { const b = ST[id] ? ST[id].box : 1; return b <= 1 ? "fill" : b === 2 ? "order" : b === 3 ? "letters" : "type"; }
function startSession() {
  const q = dueItems().slice(0, 8); if (!q.length) { toast("Nothing is due right now"); return; }
  SESS = { q, i: 0, res: [] }; D = newDrill(modeFor(q[0]), q[0], "session", { pct: 0.5 }); go("drill");
}
VIEWS.sessionEnd = function () {
  const r = SESS ? SESS.res : [];
  let h = pageHead("Practice complete", r.length ? "Well done" : "All done", r.length ? "You practiced " + r.length + (r.length === 1 ? " verse" : " verses") + " today." : "");
  h += '<ul class="rows">' + r.map((x) => { const it = BY[x.id]; return '<li><div class="row nonum"><span class="row-main"><span class="row-ref">' + esc(it.ref) + '</span><span class="row-blurb">' + Math.round(x.score * 100) + "% · " + dueText(x.id) + "</span></span></div></li>"; }).join("") + "</ul>";
  return h + '<div class="cta"><button class="btn" data-act="tab" data-tab="today">Back to Today</button></div>';
};

/* ---------- learn flow ---------- */
const LSTEPS = ["Read and listen", "Say it in pieces", "Fill some blanks", "Fill more blanks", "Type it"];
VIEWS.learn = function () {
  const it = BY[L.id];
  let h = topbar("Memorize") + '<header class="page-head"><p class="eyebrow">Step ' + (L.step + 1) + " of 5 · " + LSTEPS[L.step] + "</p><h1>" + esc(it.ref) + "</h1></header>";
  h += '<div class="steps">' + LSTEPS.map((_, i) => '<i class="' + (i <= L.step ? "on" : "") + '"></i>').join("") + "</div>";
  if (L.step === 0) {
    h += '<blockquote class="scripture">' + esc(it.text) + ESV + '</blockquote><p class="prose sm">Read it slowly. Then say it out loud once. Hearing yourself say it helps it stay.</p><div class="tools">' + (canSpeak ? '<button class="tool" data-act="hear" data-id="' + L.id + '">' + ICON.phones + "Hear it</button>" : "") + '</div><div class="cta"><button class="btn" data-act="lnext">I’ve read it aloud</button></div>';
  } else if (L.step === 1) {
    const ch = chunkify(it.text), shown = Math.min(L.piece, ch.length);
    h += '<p class="small">Say each piece aloud as it appears. Then tap to add the next one.</p><div class="scripture" style="font-style:normal">' + ch.map((c, i) => '<span style="' + (i < shown ? "" : "visibility:hidden") + (i === shown - 1 ? ";color:var(--accent)" : "") + '">' + esc(c) + " </span>").join("") + "</div>";
    h += '<div class="cta">' + (shown < ch.length ? '<button class="btn" data-act="piece">Show next piece (' + shown + " of " + ch.length + ")</button>" : '<button class="btn" data-act="lnext">Now fill some blanks</button>') + '<button class="btn ghost small" data-act="piecereset">Start over</button></div>';
  } else if (L.step === 4 && L.typing) {
    h += '<div id="drill">' + drillBody() + "</div>";
    if (D.done) h += (D.score >= 0.7 ? '<div class="cta"><button class="btn" data-act="ldone">Finish</button></div>' : '<div class="cta"><button class="btn" data-act="lagain">Try again</button><button class="btn ghost" data-act="ldone">Finish and review tomorrow</button></div>');
  } else {
    h += '<div id="drill">' + drillBody() + "</div>";
    if (D.done) h += '<div class="cta"><button class="btn" data-act="lnext">' + (L.step === 3 ? "Last step: type it" : "Continue") + '</button><button class="btn ghost small" data-act="lagain">Try again</button></div>';
  }
  return h;
};
function enterLearnStep() {
  if (L.step === 2) D = newDrill("fill", L.id, "learn", { pct: 0.4, max: 14 });
  else if (L.step === 3) D = newDrill("fill", L.id, "learn", { pct: 0.8, max: 18 });
  else if (L.step === 4) { D = newDrill("type", L.id, "learn", {}); L.typing = true; }
  swap("learn");
}

/* ---------- progress, about ---------- */
VIEWS.progress = function () {
  const ids = Object.keys(ST).filter((i) => BY[i]), n = { done: 0, strong: 0, learning: 0, new: 0 };
  ids.forEach((i) => n[status(i).k]++);
  const total = Object.keys(DAYS).length;
  let h = pageHead("How it’s going", "Progress", "Look how far you’ve come. Every verse you learn stays with you.");
  h += '<div class="stat"><div><b>' + n.done + "</b><span>Memorized</span></div><div><b>" + (n.strong + n.learning + n.new) + "</b><span>In progress</span></div><div><b>" + total + "</b><span>Days practiced</span></div></div>";
  h += '<h2 class="h2">This week</h2><div class="card">' + weekDots() + "</div>";
  h += '<h2 class="h2">By line</h2><div class="card">' + LINES.map((s) => {
    const its = ITEMS.filter((i) => i.sec === s.id), dn = its.filter((i) => ST[i.id] && ST[i.id].box >= 6).length, lr = its.filter((i) => ST[i.id]).length;
    return '<div><p style="display:flex;justify-content:space-between;gap:.5rem;font-size:.9rem"><span>' + esc(s.name) + '</span><span class="small">' + dn + " memorized · " + lr + " of " + its.length + ' started</span></p><div class="bar"><span data-w="' + Math.round(100 * lr / its.length) + '"></span></div></div>';
  }).join("") + "</div>";
  const m = ids.filter((i) => status(i).k === "done");
  h += '<h2 class="h2">Memorized</h2>' + (m.length ? '<ul class="rows">' + m.map((i) => itemRow(BY[i])).join("") + "</ul>" : '<p class="empty">Your memorized verses will appear here. A verse counts as memorized after you have recalled it correctly several times over a few weeks.</p>');
  return h + lightCard();
};
VIEWS.about = function () {
  function seg(name, opts, val) { return '<div class="seg" role="group" aria-label="' + name + '">' + opts.map((o) => '<button data-act="' + name + '" data-val="' + o[0] + '" aria-pressed="' + (String(val) === String(o[0])) + '">' + o[1] + "</button>").join("") + "</div>"; }
  let h = pageHead("Straight Path Memory", "About", "A free Bible memory app from Straight Path Devotionals.");
  h += '<div class="card"><h2>Settings</h2><div class="setting"><span class="eyebrow">Text size</span>' + seg("size", [["s", "Smaller"], ["m", "Standard"], ["l", "Larger"]], PREFS.size) + "</div>" + (canSpeak ? '<div class="setting"><span class="eyebrow">Reading speed for “Hear it”</span>' + seg("speed", [[0.75, "Slower"], [0.9, "Normal"], [1.05, "Faster"]], PREFS.rate) + "</div>" : "") + "</div>";
  h += '<h2 class="h2">How it works</h2><ol class="how-list"><li><b>Memorize.</b> Pick any verse and follow five short steps: read it, say it in pieces, fill in blanks, then type it.</li><li><b>Understand.</b> Open “In the Bible” to see who said it, to whom, when and why. Open “Live It” for one way to put it into practice today.</li><li><b>Practice.</b> Four ways keep it fresh: fill the blanks, put it in order, first letters, and typing it from memory.</li><li><b>Review.</b> Verses come back at growing gaps: tomorrow, then in a few days, then weeks. You only review what’s due.</li></ol>';
  h += '<p class="prose sm" style="margin-top:.8rem">There is no pressure here. Some days you will have energy for a verse; other days a few minutes of reading is enough. Both are good.</p>';
  h += '<h2 class="h2">Share</h2><div class="cta" style="margin-top:0"><button class="btn" data-act="share">' + ICON.share + 'Share this app</button><a class="btn ghost" href="' + LINK + '" target="_blank" rel="noopener">More free devotionals</a></div>';
  h += '<h2 class="h2">Your progress</h2><p class="small">Saved only on this device, in this browser. Nothing is sent anywhere.</p><div class="cta"><button class="btn ghost small" data-act="reset">Reset my progress</button></div>';
  h += '<div class="prose sm" style="margin-top:1.4rem"><p>Free, from <a href="' + LINK + '">Straight Path Devotionals</a>, a 501(c)(3) nonprofit ministry (EIN 43-2669434). Share freely.</p><p>This app is not a replacement for the Bible. These verses are doorways: read the chapters around them.</p><p>The notes were written with the help of AI (Claude, by Anthropic).</p><p>Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. <a href="https://www.esv.org/">ESV.org</a></p></div>';
  return h;
};

/* ---------- events ---------- */
document.addEventListener("input", (e) => { if (e.target && e.target.id === "q") { QUERY = e.target.value; const l = document.getElementById("lib"); if (l) l.innerHTML = libList(); } });
function shake(el) { if (!el) return; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
function nextActive() { for (let k = 0; k < D.hidden.length; k++) if (!D.filled[D.hidden[k]]) return D.hidden[k]; return null; }
let resetArmed = false;
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b || !ITEMS.length) return;
  const a = b.dataset.act, d = b.dataset;
  switch (a) {
    case "back": return back();
    case "tab": return setTab(d.tab);
    case "verse": return go("verse", { id: d.id });
    case "goto": return swap("verse", { id: d.id });
    case "filter": FILTER = d.f; return render();
    case "hear": return hear(d.id);
    case "copy": { const it = BY[d.id]; const txt = it.ref + "\n" + it.text + "\n(ESV)"; try { navigator.clipboard.writeText(txt).then(() => toast("Verse copied"), () => toast("Could not copy")); } catch (x) { toast("Could not copy"); } return; }
    case "add": addItem(d.id); toast("Added to your verses"); return render();
    case "remove": delete ST[d.id]; save(); toast("Removed"); return render();
    case "learn": addItem(d.id); L = { id: d.id, step: 0, piece: 1, typing: false }; return go("learn");
    case "lnext": L.step++; L.piece = 1; return L.step >= 2 ? enterLearnStep() : swap("learn");
    case "piece": L.piece++; return render();
    case "piecereset": L.piece = 1; return render();
    case "lagain": enterLearnStep(); return;
    case "ldone": {
      const s = ST[L.id]; s.learned = true; s.box = Math.max(s.box, 1); s.due = TODAY + 1; s.best = Math.max(s.best || 0, D.score || 0); s.last = TODAY; DAYS[dayKey(TODAY)] = (DAYS[dayKey(TODAY)] || 0) + 1; save();
      toast("Nicely done. It will come back for review tomorrow."); stack.pop(); return swap("verse", { id: L.id });
    }
    case "drill": D = newDrill(d.mode, d.id, "solo", { pct: 0.5 }); return go("drill");
    case "again": D = newDrill(D.mode, D.id, D.ctx, D.opt); return render();
    case "switch": { const ms = ["fill", "order", "letters", "type"], nm = ms[(ms.indexOf(D.mode) + 1) % 4]; D = newDrill(nm, D.id, D.ctx, D.opt); return render(); }
    case "session": return startSession();
    case "sess-next": SESS.i++; D = newDrill(modeFor(SESS.q[SESS.i]), SESS.q[SESS.i], "session", { pct: 0.5 }); return render();
    case "sess-end": return swap("sessionEnd");
    case "slot": if (!D.done && !D.filled[+d.i]) { D.active = +d.i; render(); } return;
    case "pick": {
      const bk = D.bank[+d.k]; if (!bk || bk.used || D.done) return;
      if (D.active == null || D.filled[D.active]) D.active = nextActive();
      if (bk.n === D.toks[D.active].n) { bk.used = true; D.filled[D.active] = true; D.active = nextActive(); if (D.active == null) { finishDrillRender(); return; } return render(); }
      D.misses++; shake(b); toast("Not that one. Try again."); return;
    }
    case "hint":
      if (D.done) return; if (D.active == null || D.filled[D.active]) D.active = nextActive();
      for (let k = 0; k < D.bank.length; k++) if (!D.bank[k].used && D.bank[k].n === D.toks[D.active].n) { D.bank[k].used = true; break; }
      D.misses++; D.filled[D.active] = true; D.active = nextActive(); if (D.active == null) { finishDrillRender(); return; } return render();
    case "tile": {
      if (D.done) return; const want = D.picked.length, ci = +d.i;
      if (D.chunks[ci] === D.chunks[want]) { D.picked.push(ci); if (D.picked.length === D.chunks.length) finishDrill(D.chunks.length / (D.chunks.length + D.misses)); return render(); }
      D.misses++; shake(b); toast("Not that piece. Try again."); return;
    }
    case "undo": D.picked.pop(); return render();
    case "reveal": D.revealed = true; return render();
    case "rate": finishDrill(+d.s); return render();
    case "check": doCheck(); return render();
    case "peek": { D.peek = true; D.misses++; const tav = document.getElementById("ta") ? document.getElementById("ta").value : ""; render(); const t2 = document.getElementById("ta"); if (t2) t2.value = tav; return; }
    case "size": PREFS.size = d.val; save(); applyPrefs(); return render();
    case "speed": PREFS.rate = +d.val; save(); return render();
    case "share":
      if (navigator.share) { try { navigator.share({ title: "Straight Path Memory", text: "A free app to help you memorize 77 of the Bible’s best-loved verses, from Straight Path Devotionals.", url: location.origin + "/" }).catch(() => {}); } catch (x) {} } else { try { navigator.clipboard.writeText(location.origin + "/").then(() => toast("Link copied")); } catch (x) {} } return;
    case "reset":
      if (!resetArmed) { resetArmed = true; b.textContent = "Tap again to erase everything"; setTimeout(() => { resetArmed = false; }, 4000); return; }
      resetArmed = false; ST = {}; DAYS = {}; save(); toast("Progress reset"); return render();
  }
});
function finishDrillRender() { finishDrill(D.hidden.length / (D.hidden.length + D.misses)); render(); }

/* ---------- verse text (ESV, from Crossway's API via /api/esv) ---------- */
let TEXT = (() => { try { return JSON.parse(localStorage.getItem("himh1:text") || "{}"); } catch (e) { return {}; } })();
async function loadText() {
  if (STATIONS.every((s) => TEXT[s.id])) return true;
  try {
    const r = await fetch("/api/esv"); const j = await r.json();
    if (!r.ok || !j.texts) throw new Error(j.error || "failed");
    TEXT = Object.assign({}, TEXT, j.texts);
    try { localStorage.setItem("himh1:text", JSON.stringify(TEXT)); } catch (e) {}
    return STATIONS.some((s) => TEXT[s.id]) ? true : "key";
  } catch (e) { return e.message === "missing_key" ? "key" : false; }
}
function buildItems() {
  ITEMS = STATIONS.filter((s) => TEXT[s.id]).map((s) => ({ id: s.id, ref: s.ref, n: s.n, sec: LINES[s.line].id, text: TEXT[s.id] }));
  BY = {}; ITEMS.forEach((i) => (BY[i.id] = i));
}
// Always check for updated text (e.g. after the owner re-saves cleaned verses) and refresh quietly.
async function refreshText() {
  try {
    const r = await fetch("/api/esv", { cache: "no-store" }); const j = await r.json();
    if (!r.ok || !j.texts) return;
    if (JSON.stringify(j.texts) === JSON.stringify(TEXT)) return;
    TEXT = j.texts; try { localStorage.setItem("himh1:text", JSON.stringify(TEXT)); } catch (e) {}
    const onDrill = ["drill", "learn"].includes(cur().v);
    buildItems(); if (!onDrill) render();
  } catch (e) {}
}
(async function start() {
  const ok = await loadText();
  if (ok === true) { buildItems(); render(); refreshText(); return; }
  mainEl.innerHTML = '<div class="notice"><p>' + (ok === "key" ? "The verses are on their way. Please check back soon." : "The verses need an internet connection the first time. After that they’re saved on your device.") + '</p><button class="btn" onclick="location.reload()">Try again</button></div>';
})();
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js"));
