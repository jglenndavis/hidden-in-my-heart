// Returns the ESV text for the app's 77 stations, from Crossway's ESV API.
// The key lives only in the Netlify environment variable ESV_API_KEY.
// Results are cached at Netlify's CDN so Crossway is called rarely.
import { STATIONS, apiRef } from "../../site/data.js";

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
  if (!key) return Response.json({ error: "missing_key" }, { status: 503 });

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

  return Response.json(
    { texts },
    { headers: {
        "Cache-Control": "public, max-age=3600",
        "Netlify-CDN-Cache-Control": "public, durable, max-age=2592000",
      } },
  );
};

export const config = { path: "/api/esv" };
