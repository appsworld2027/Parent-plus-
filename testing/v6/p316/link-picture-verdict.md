# P316: link picture and preview proof (P318), 26 Dec 2026

**MERGE into `v6/v65-build`**, for the code of commit `212df483e331979683c17d3b83c3e30726974354` (difference from 7cf510ee1). L1 must be closed before the final joined version. The design text in the same branch follows P314's two rulings first (see 906-verdict-2.md).

| # | Sev. | What | Correction |
|---|---|---|---|
| L1 | S3 | **The page undoes the new head when it opens.** `PublicPage.tsx` writes `pageHead` of `src/coachpage/pageV2.ts` over the server's tags. Run for a page from set-up: description "Drawing for ages  in .", alt "Drawing by ", the old picture, and no coach's name in the title. WhatsApp and Facebook do not run the page; Google does, and the browser tab shows it | `pageHead` leaves out what is missing, takes the name the page shows, and keeps the server's picture. One test that both heads say the same. Older than this commit, but section 5.2 asks for it |
| L2 | S4 | When only `v6_page_extra` fails, the answer with the present picture is kept like a good one (30 seconds), and WhatsApp keeps what it saw | Do not store that answer |

What I tried
- 32 tests of the three head files pass. The preview test passes (7), and fails (2) when I remove the guard on Send, so it notices a fault.
- A name with quotes and a script tag comes out harmless. An answer that is a list instead of a page, a foreign host, a refused, broken or slow second answer: the default page or the present picture, as written.
- Closed page: no name, no subject, `no-store`. Foreign host: page unchanged.
- All 20 pictures looked at: no head or face is cut. Size, weight and names are tested.
- Subjects nobody drew (painting, sketching, yoga, swimming) and no gender keep the present picture, as the text says.
- Types: 0 problems. `check:library`, `check:docs`: 0 problems. Component tests: 3,023 pass. Unit tests: 11,161 pass, 2 fail as expected (marked so in the code).

NOT RUN: the function on Vercel; a real WhatsApp or Facebook preview; `test:v6`. V6.5's new places for the preview (Your page, Your page is ready) must be added to the preview test by P320 and P319.
