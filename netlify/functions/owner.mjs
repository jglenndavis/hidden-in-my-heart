// Owner-only: saves verse text the site owner pasted on /owner.html.
// Protected by the OWNER_KEY environment variable (a passphrase set in Netlify).
import { getStore } from "@netlify/blobs";
import { purgeCache } from "@netlify/functions";
import { STATIONS } from "../../site/data.js";

const IDS = new Set(STATIONS.map((s) => s.id));

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const ownerKey = Netlify.env.get("OWNER_KEY");
  if (!ownerKey) return Response.json({ error: "OWNER_KEY is not set in Netlify yet." }, { status: 503 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  if (body.key !== ownerKey) return Response.json({ error: "That passphrase doesn't match." }, { status: 401 });

  const incoming = {};
  for (const [id, text] of Object.entries(body.texts || {})) {
    if (IDS.has(id) && typeof text === "string" && text.length > 0 && text.length < 2000) incoming[id] = text.replace(/\s+/g, " ").trim();
  }
  const store = getStore("verse-text");
  const current = (await store.get("texts", { type: "json" })) || {};
  const merged = body.replace ? incoming : { ...current, ...incoming };
  await store.setJSON("texts", merged);
  try { await purgeCache({ tags: ["esv"] }); } catch {}
  return Response.json({ saved: Object.keys(incoming).length, total: Object.keys(merged).length });
};

export const config = { path: "/api/owner" };
