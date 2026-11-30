// Returns the ESV text for the app's 77 stations.
// With ESV_API_KEY set (Netlify env var), text comes from Crossway's ESV API.
// Until then, it serves the text the owner pasted on /owner.html (Netlify Blobs).
// Results are cached at Netlify's CDN (tag "esv"; saving on /owner.html purges it).
import { getStore } from "@netlify/blobs";
import { STATIONS, apiRef } from "../../site/data.js";

const CACHE = {
  "Cache-Control": "public, max-age=3600",
  "Netlify-CDN-Cache-Control": "public, durable, max-age=2592000",
  "Netlify-Cache-Tag": "esv",
};

const OPTS = {
  "include-passage-references": "false",
  "include-verse-numbers": "false",
  "include-first-verse-numbers": "false",
  "include-footnotes": "false",
  "include-footnote-body": "false",
  "include-headings": "false",
  "include-short-copyright": "false",
  "include-copyright": "false",
  "include-passage-horizontal-lines": "false",
  "include-heading-horizontal-lines": "false",
  "include-selahs": "true",
  "indent-paragraphs": "0",
  "indent-poetry": "false",
  "indent-declares": "0",
  "indent-psalm-doxology": "0",
  "line-length": "0",
};

const clean = (t) => String(t || "").replace(/\s+/g, " ").trim();

// esv.org cross-reference letters that happened to form real words, so the
// paste cleaner could not catch them. Keyed by station so nothing else changes.
const PASTE_FIXES = {
  "rom8-28": { sall: "all" },
  "jn1-1": { ethe: "the" },
  "heb4-12": { factive: "active" },
  "gal5-22": { glove: "love" },
  "acts1-8": { rend: "end" },
};
function fixPasted(texts) {
  const out = { ...texts };
  for (const [id, map] of Object.entries(PASTE_FIXES)) {
    if (!out[id]) continue;
    out[id] = out[id].split(" ").map((w) => {
      const m = w.match(/^([“‘"(]*)([A-Za-z]+)(.*)$/);
      return m && map[m[2]] ? m[1] + map[m[2]] + m[3] : w;
    }).join(" ");
  }
  return out;
}

async function ask(key, refs) {
  const url = "https://api.esv.org/v3/passage/text/?" +
    new URLSearchParams({ q: refs.map(apiRef).join("; "), ...OPTS });
  const r = await fetch(url, { headers: { Authorization: "Token " + key } });
  if (!r.ok) throw new Error("ESV API " + r.status);
  const data = await r.json();
  return data.passages || [];
}

export default async () => {
  const key = Netlify.env.get("ESV_API_KEY");
  if (!key) {
    const pasted = await getStore("verse-text").get("texts", { type: "json" });
    if (pasted && Object.keys(pasted).length) return Response.json({ texts: fixPasted(pasted) }, { headers: CACHE });
    return Response.json({ error: "missing_key" }, { status: 503 });
  }

  const texts = {};
  try {
    // Two queries (alternating stations) so neighbouring verses such as
    // Romans 12:1 and 12:2 are never merged into one passage.
    for (const parity of [0, 1]) {
      const group = STATIONS.filter((_, i) => i % 2 === parity);
      const passages = await ask(key, group.map((s) => s.ref));
      if (passages.length === group.length) {
        group.forEach((s, i) => (texts[s.id] = clean(passages[i])));
      } else {
        for (const s of group) texts[s.id] = clean((await ask(key, [s.ref]))[0]);
      }
    }
  } catch (e) {
    return Response.json({ error: "esv_unavailable" }, { status: 502 });
  }

  return Response.json({ texts }, { headers: CACHE });
};

export const config = { path: "/api/esv" };
