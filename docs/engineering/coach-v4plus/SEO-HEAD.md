# Server-side page head for the public coach page (register 8.14)

**Problem.** The Expo web export is one static `index.html`. The coach page sets its title, `og:*` and `twitter:*` tags from the browser after load, so crawlers that do not run JavaScript (WhatsApp, Facebook) only see the site default.

**Route (free, no new service).** `vercel.json` rewrites `/c/:ref` to the Vercel function `api/coach-head.ts` (before the SPA catch-all). The function:
1. reads the exported `/index.html` from the same deployment (502 only if that fails);
2. validates the ref with `refFromPath` (64-character token or slug shape);
3. calls the existing guest RPC `public_coach_page_v2` (published snapshot only) with the public client key from `config/public-client.json` (or `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`), 2.5 s timeout;
4. injects the head built by `src/coachpage/serverHead.ts` and returns the HTML (`s-maxage=60`).

**Privacy and safety rules (tested in `tests/v4plus/server-head*.test.ts`).**
- Only `coach_name`, `activity`, `age_group`, `area` are read; no photo, contact, price, about text, children or token appear in the head.
- Unpublished, unverified or missing page: the RPC returns null, so the unchanged site default is served. Any RPC error, timeout, malformed payload, bad ref, missing config or unsafe host also serves the default (fail closed).
- All values are HTML-escaped; control and format characters stripped; lengths capped; origin must be `https` with host characters only.
- `robots` stays `noindex,nofollow` for every page (`SERVER_HEAD_INDEXING = false`) while D-V4P-03 is unresolved; the existing `X-Robots-Tag` header for token links is untouched. Option B (indexing) needs a founder yes and flipping that constant.
- The client-side head (`PublicCoachPage.tsx`) still runs and overwrites the same tags for browsers.
- The preview image is the fixed `/og-coach-page.png`, never the coach photo.
- No database change, no candidate migration.

**Technical appendix.** *What:* a serverless function that rewrites HTML on request. *Why:* link-preview bots do not run scripts. *Where:* between Vercel's router and the static export. *PM model:* a receptionist who writes the name on the envelope before it leaves, instead of the recipient writing it after opening.

## Status
| Check | Result |
|---|---|
| Unit tests (escaping, fail-closed, unpublished, injection) and handler test with fake fetch | PASS (local vitest) |
| vercel.json rewrite order test | PASS |
| Live crawler check (WhatsApp / Facebook debugger, `curl -A facebookexternalhit` on the Vercel preview) | NOT RUN: needs the Vercel preview of this branch |
| Function runtime on Vercel (Request/Response signature, bundling of `src/` and `config/`) | NOT RUN: needs the preview; first thing to check |
| Real RPC call against `parentplus-dev` | NOT RUN |
