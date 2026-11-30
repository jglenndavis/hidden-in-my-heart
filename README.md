# Straight Path Memory

A free Bible memory game from Straight Path Devotionals: 77 best-loved verses (ESV), 11 lines of 7 stations.

- `site/` is the app (static, no build). `site/data.js` holds the 77 references.
- Verse text comes from Crossway's ESV API through `netlify/functions/esv.mjs` (served at `/api/esv`, CDN-cached; the app also saves it on the device).
- **Setup:** in Netlify → Site configuration → Environment variables, add `ESV_API_KEY` (free non-commercial key from https://api.esv.org). Never commit the key.
- Bump `CACHE` in `site/sw.js` on every deploy.

## Until the ESV key is approved
- `/owner.html` (owner only, not linked) lets the owner paste verses copied from esv.org; they're saved in Netlify Blobs and served by `/api/esv` when no `ESV_API_KEY` is set.
- Requires the `OWNER_KEY` environment variable (a passphrase the owner chooses). Once `ESV_API_KEY` is set, the API text is used instead.
