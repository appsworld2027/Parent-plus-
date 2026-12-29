# Server-side page head for the public coach page (register 8.14)

**Problem.** The Expo web export is one static `index.html`. The coach page sets its title, `og:*` and `twitter:*` tags from the browser after load, so crawlers that do not run JavaScript (WhatsApp, Facebook) only see the site default.

**Route (free, no new service).** `vercel.json` rewrites `/c/:ref` to the Vercel function `api/coach-head.ts` (before the SPA catch-all). The function:
1. reads the exported `/index.html` from the same deployment (502 only if that fails);
2. validates the ref with `refFromPath` (64-character token or slug shape);
3. calls two guest RPCs at once, `public_coach_page_v2` (published snapshot only) and `v6_page_extra` (name, subject and gender only are read), with the public client key from `config/public-client.json` (or `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`), 2.5 s timeout;
4. injects the head built by `src/coachpage/serverHead.ts` and returns the HTML (kept 30 seconds, an old one 30 more; an answer without a page, or without the character's facts, is not kept).

**Origin pinning (QA-13).** The function never trusts a request header for where to fetch or what to write. Trusted origins come only from `SERVER_HEAD_ORIGINS` (comma-separated hosts or `https://` origins; `http://` is refused) plus Vercel's own `VERCEL_URL`, `VERCEL_BRANCH_URL` and `VERCEL_PROJECT_PRODUCTION_URL`. A request whose host is not in that list (a spoofed `x-forwarded-host`) gets the default `index.html` from the first trusted origin, no RPC call and no head; with no trusted origin configured it returns 502. **Set `SERVER_HEAD_ORIGINS` for any custom domain not covered by the Vercel variables.** `buildServerHead` takes the page kind: only a slug page can ever be indexable (and only if `SERVER_HEAD_INDEXING` flips); a token page is always `noindex`.

**Privacy and safety rules (tested in `tests/v4plus/server-head*.test.ts`).**
- Only the name, `activity`, `age_group`, `area`, subject and gender are read; area, age group and name may be missing (V6-R-37). No photo, contact, price, about text, children or token appear in the head.
- Unpublished, unverified or missing page: the RPC returns null, so the site default is served with the present picture and nothing about the coach. The same for an RPC error, timeout, malformed payload, bad ref or missing config (fail closed). A host that is not trusted gets the default page unchanged.
- All values are HTML-escaped; control and format characters stripped; lengths capped; origin must be `https` with host characters only.
- `robots` is `index,follow` for a published slug page (`SERVER_HEAD_INDEXING = true` since 17 Dec, QA-DEF-6311: D-V4P-03 was decided on 14 Dec and the client head already said index,follow) and `noindex,nofollow` for every token page; the `X-Robots-Tag` header for token links is untouched. Setting the constant back to false is the one-line rollback.
- The client-side head (`PublicCoachPage.tsx`) still runs and overwrites the same tags for browsers.
- The preview image (V6.5 section 5.2) is the coach's drawn character for the subject and gender, a ready-made file (`public/library/link-*.jpg`, listed in `src/library/data/link-pictures.json`, made by `scripts/build-link-pictures.mjs`); without a gender it is the avatar the app shows inside, the coach's own choice or the neutral one (V6-R-46); for a subject nobody drew or any failure `/og-coach-page.png`. Never the coach photo.
- No database change, no candidate migration.

**Technical appendix.** *What:* a serverless function that rewrites HTML on request. *Why:* link-preview bots do not run scripts. *Where:* between Vercel's router and the static export. *PM model:* a receptionist who writes the name on the envelope before it leaves, instead of the recipient writing it after opening.

## Status
| Check | Result |
|---|---|
| Unit tests (escaping, fail-closed, unpublished, injection) and handler test with fake fetch | PASS (local vitest) |
| vercel.json rewrite order test | PASS |
| Live crawler check on the Vercel preview, unpublished or unknown slug (fail closed) | PASS 16 Dec 2026 (section below); published slug head NOT RUN: no published fictional page on parentplus-dev |
| Function runtime on Vercel (Request/Response signature, bundling of `src/` and `config/`) | PASS 16 Dec 2026: the rewrite answers 200 with s-maxage caching (`x-vercel-cache: HIT` on repeat); a published-slug head is NOT RUN |
| Real RPC call against `parentplus-dev` | NOT RUN |

## Live crawler check, 16 Dec 2026
Target: Vercel preview of root @282d66cd, which predates later merges (`dpl_5F4VA1BoyX1TJuFFrQAaWrfhyhVJ`, `parent-plus-varcel-373mhzry1-appsworld2027.vercel.app`). The preview is protected: plain `curl` gets HTTP 403 (Vercel Security Checkpoint), so the script first opens the Vercel share link in Playwright chromium to obtain the access cookie, then sends the bot requests with that cookie.

Re-run (share link from the Vercel MCP `get_access_to_vercel_url`, fictional slugs only):
```js
const {chromium}=require('playwright'); const U='https://<preview-host>';
const b=await chromium.launch(); const c=await b.newContext(); const p=await c.newPage();
await p.goto(U+'/?_vercel_share=<token>',{waitUntil:'networkidle'});
for (const ua of ['Googlebot/2.1','WhatsApp/2.23.20','Mozilla/5.0 Chrome'])
  for (const path of ['/c/fictional-clay','/c/no-such-slug-zz']) {
    const r=await c.request.get(U+path,{headers:{'user-agent':ua}}); const t=await r.text();
    console.log(ua,path,r.status(),t.length,t.match(/<title>[^<]*<\/title>|<meta [^>]*(robots|og:title|og:image|description)[^>]*>/gi));
  }
```
Observed (all 6 requests identical): HTTP 200, body 1368 bytes, head tags found: `<title>Coach Plus</title>` only (no `description`, `robots`, `og:*` or `twitter:*` meta injected). Response headers for `/c/fictional-clay` (Googlebot): `content-type: text/html; charset=utf-8`, `cache-control: public`, `x-vercel-cache: HIT`, `x-robots-tag: noindex`, `x-frame-options: DENY`. Reading: neither slug is a published page on `parentplus-dev`, so the function failed closed and served the unchanged site default, as designed. Not shown: a published slug (needs a fictional published page; hosted data change, not done).

`SERVER_HEAD_ORIGINS`: not needed on Vercel hosts (`VERCEL_URL`, `VERCEL_BRANCH_URL`, `VERCEL_PROJECT_PRODUCTION_URL` are trusted automatically by `trustedOrigins`); set it only for a custom domain.
