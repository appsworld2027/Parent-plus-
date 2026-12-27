# P316: verdict on pull request #906 (V6.5 documents), 26 Dec 2026

**CHANGES NEEDED.** Commit reviewed: `a0fb0e28df3132f41253bf8aed4bb296ac1506d0` into `v6/integration` 93e7ca0cb. It counts for this commit only.

The direction is sound and nothing hosted is touched. Six findings (F1 to F5 and F9) make the design miss its own rule R-71, lose something the app has, or overturn a decision unsaid; they are corrected in text, before SQL is written. F6 to F12 belong in the same edit. F13 can follow.

How: the SQL chain of the repository on an in-memory database (PGlite, fictional data), the real `buildServerHead`, and both prototypes in Chromium. Output of both probes: `906-probe-output.txt`. The script of the second is `906-probe-2.ts.txt`; the script of the first was not kept, only its output.

## Findings

| # | Sev. | Where | What is wrong, and the evidence | Smallest correction |
|---|---|---|---|---|
| F1 | S2 | 5.1, R-71 | **A used address goes to a stranger.** The address lives only on the coach's row. Probe: coach A deleted, coach B publishes `ananya-drawing`, and A's address opens B's page ("Chess"). The same after A changes address. With automatic names this will happen by itself | Every address ever given is recorded and never given to another coach, also after deletion. After deletion keep only a hash, because the address holds a first name |
| F2 | S2 | 5.1, R-71, 10.2, 10.3 | **A child who joins later closes the address without a tap.** `recheck_published_page` empties the address when a child has the coach's first name. Probe: "Ananya Rao" joins, `/c/ananya-drawing` answers nothing, publishing again does not bring it back. Under 5.1 the next publish would give a new address, so the printed code stays dead | P314 rules and writes it down. Recommended: an *automatic* address already given keeps opening for its coach while the page is live (it was made from the coach's own name before the child was there); a new one is chosen only at first publish. An address a coach typed keeps today's stricter rule. Otherwise: write the exception into R-71 and tell the coach |
| F3 | S2 | 5.1 "No backfill" | **A page already live has no "next publish".** Its bar offers Unpublish and Share only; `publish_coach_page` runs on a live page only when "Correct what parents read" is saved. So Share, QR and copy give the 64-character link, and Unpublish kills it: the very gap 5.1 closes. "Use the slug address" cannot be met for these pages | Say how a live page gets one: a small owner-only step that gives an address to a live page without one, called when Share your page opens; it publishes no draft text. Say plainly that codes already printed with a 64-character link still die at Unpublish |
| F4 | S2 | 5.2 | **"Every coach's link shows the same picture" is not true.** Set-up saves an empty area (`src/v6/week/service.ts:94`), and `parsePublishedSnapshot` returns nothing for an empty area. Probe: no head at all. `public/index.html` has no `og:` tag, so such a link shows "Coach Plus" and no picture, and the fallback "the present picture" does not exist there either. With an area but no age the text is "Drawing for ages in Indiranagar." The coach's name is empty too (`coach_name` is `''` for a coach without the old profile) | Correct the gap. Add to the design: a head without area or age, a sentence that leaves out what is missing, the name from `v6_page_extra`, and the present picture written into the head on every failure |
| F5 | S2 | CHG-20, section 6 | **"Correct what parents read" has no place any more.** It is a row under "Share it" (05-DECISIONS, line 105: a public page must be correctable). V6.5's Your page has only the parent's view and one bar. 4.1 still says a refusal "opens its correction" | Add a ruling: the app's correction stays, and where it opens. Without it the coach cannot repair ages, area, fee or a class shown |
| F6 | S3 | 5.1 `free_page_slug` | **Name, subject and checks are not defined.** `provider_profiles.name` is empty for V6 coaches. Only `slug_names_learner` is named, but publish also runs `page_field_errors`: probe, the names "Insta" and "Ig" are refused with every subject. `coach-art-xxxx` is refused for ever when a child is called Art, and four random letters can spell a child's name | First word of the name the page shows; subject from the library id, never typed text. Each candidate passes both checks. A fixed number of tries, then `coach-` and eight consonants; if that fails, publish without an address rather than refuse |
| F7 | S3 | 5.1 "the unique index decides" | There are **two** unique indexes, on `coach_pages` and on `coach_page_snapshots`. Probe: an address free in the first and held in the second makes publish fail with a raw 23505 | "Loser tries the next" covers both, inside one retry loop. F1's record can be the one place that decides |
| F8 | S3 | 5.1, CHG-20 | **Pages become findable, and the document does not say so.** A 64-character page is `noindex`; an address page is `index,follow` (`serverHead.ts`), and first name plus subject can be guessed. The founder decided this for readable addresses (D-V4P-03, 14 Dec), when a coach chose one; now every coach gets one. The prototype's message says "Only people you share it with see it" | State it in 5.1 and tell the founder. Never use that prototype sentence. Do not decide more here |
| F9 | S2 | R-71 | **Overturns an approved V6 decision without saying so.** 05-DECISIONS, section 6 table: "Unpublish and then Publish makes a new link. Deliberate privacy reset: a link that was switched off never works again". Also CP-06 and CP-09 (`coach-plus-coach-page/ACCEPTANCE.md`). Effect: a coach can no longer unpublish to shake off people who have the link | One row in section 6 of this document, one line in 05-DECISIONS at the old row and one in PRODUCT_MASTER section 4: R-71 replaces them, with the effect named, and the founder is told |
| F10 | S3 | CHG-22 | Only the coach page has the title "Parent view · Parents don't see this bar or the menu". The other two say "Ask & learn · Answers come from the coach's own facts" and "Express interest · Goes straight to the coach" | Correct the row; the menu stays on all three |
| F11 | S3 | 4.3, section 5 | "Ask uses the published answers" is not true since 202612252400: `get_shared_coach_faq_by_ref` answers `{}` for every page | "Ask uses the facts on the page; anything else goes to the coach" (R-31) |
| F12 | S3 | 5.1, 5.2 | `api/coach-head.ts` lets the network keep every answer 60 seconds, and an old one 300 more. With an address that stays, a closed page can still show name and title for some minutes, and a link opened just before publishing can give WhatsApp the empty head, which WhatsApp then keeps | Do not store an answer without a page; shorten the time for one with a page; test both |
| F13 | S4 | several | Section 1 "words changed on six screens": Ask & learn and Express interest differ only by the menu. 5.1 should name `src/space/mount/service.ts:90`, which always uses the 64-character link. R-69 should say that a coach who opens their own public link counts as a visit. The pull request text says LANES and SESSION_STATE are not edited; they are | Correct the words |

## Asked, and in order

| Question | Answer |
|---|---|
| What does an unpublished address reveal? | Nothing: page, extra facts, answers and classes give the same as an unknown address; an enquiry is refused. Exception: F12 |
| "Unpublishing deletes the link, publishing makes a new one" | True for the 64-character link. The address itself already survives unpublish and publish, unless F2 |
| A 64-character link beside an address | Works while the page is live, as written |
| Reserved words | In the table check. Automatic addresses have two parts or more, so none can be equal to one |
| Two publishes of one coach, or a child added during publish | Safe: both take the row lock of `coach_pages` |
| Preview adds no visit, sends nothing | True today: `loadOwnPage` gives no `ref`, and Screens.tsx checks it |
| Next number after 202612254010; last `publish_coach_page` is 202612232010 | True. The way back must name that file |
| Prototype | sha256 and bytes match. 56 screens (`published`, `pubshare` new). 90 actions (`profback`, `pubnext` new, `fz` gone) |
| CHG-18, 19, 20, 21, 23, 26, 28 | Seen as written: 4 seconds, no menu or Back, Back from Share goes to Your page. CHG-24's Back read in the code |
| `check:docs`, `check:v6` | 0 problems each |

## NOT RUN

- Two real connections at the same moment: this is for the SQL file, on a real PostgreSQL.
- The numbers from `parentplus-dev` (14 of 68 pages, one coach with Large): I do not read the hosted database.
- What Facebook and Instagram do today; a real phone.
- CHG-25, 27, 29, 30 and 31 in detail, and stages 3 and 7 in four subjects: with the lane reviews.
- `npm run check` in full by me. GitHub's long checks on this commit were still running when I looked.

## What P318 must build in

1. One private record of every address ever given (F1): one coach each, never given again, only a hash left after deletion. No rights for `anon` or `authenticated`.
2. Tries bounded, both unique indexes covered, no raw 23505 to the coach (F6, F7).
3. Each candidate passes `page_field_errors` and `slug_names_learner`; name and subject sources as in F6.
4. The ruling on F2 in `publish_coach_page`, `recheck_published_page` **and** the three readers (`public_coach_page_v2`, `page_token_for_ref`, `get_shared_coach_faq_by_ref`). All must agree, or the page opens and the enquiry fails.
5. An address for a page that is already live, without publishing its draft (F3).
6. `free_page_slug` revoked from `public`, `anon` and `authenticated` (it takes a user id); empty `search_path`; the grants of the replaced functions unchanged, with a test.
7. Way back: the earlier bodies by file name (`publish_coach_page` of 202612232010, `recheck_published_page` of 202612141829_b). Addresses already given stay stored.
8. `coach-head`: F4 and F12. Picture names from a fixed list, never from the answer's text; both reads at the same time within the 2.5 seconds.
9. Tests that fail first: deletion then the same name; a child who joins with the coach's name; a live page without an address; two connections at once on a real PostgreSQL; names in Hindi, "Insta", a child called Art; empty area and age; unpublish then every reader.
