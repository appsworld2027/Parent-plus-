# Feature Contract: Parent info sheet and coach-shared page (Coach Plus item 6)

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

Status: AI-drafted under founder direction of 29 Nov 2026; recommended options taken; not separately approved. Slug `coach-plus-coach-page`. Roadmap: START_HERE build order item 6; requirement 1.3-F2.
Why this needs its own contract: C1.3 (`provider-listing-publish`) "Published" is PRIVATE (founder D-03: owner and admins only). This feature is a different thing: a page a coach chooses to share by link with parents. C1.3 is not changed.

## Why
A coach can hand a parent one clear page (what I teach, for which ages, where in general, how to contact me) instead of repeating it in WhatsApp. It must never expose children or a home address.

## Options considered (recommended = taken)
| Option | Choice |
|---|---|
| Visibility | A: unlisted link with a random token, no directory, no search (**recommended**). B: public directory (out: "Later"). |
| Storage | A: new additive table `coach_pages` separate from `provider_listings` (**recommended**, C1.3 stays private). B: reuse listing rows (would blur private vs shared). |
| Location | A: area only (neighbourhood or city), no street, number or pincode (**recommended**). B: free address. |
| "Sport" label | General "Activity" label in the screens; DB column of listing stays `sport` (no destructive change) (**recommended**). |
| Gate | Off by default; needs a Verified provider profile (1.3-F2 "checked coach profile"); losing Verified unpublishes at once. |

## In / Out
In: page draft, rules, publish/unpublish, share link, public read of whitelisted fields, auto-unpublish. Out: directory, search, bookings, photos, any child data, payments, exact address, WhatsApp number on the page.

## Acceptance criteria
| ID | Given | When | Then |
|---|---|---|---|
| CP-01 | any coach | opens Coach page for the first time | status "Off"; no link exists; nothing is public |
| CP-02 | coach not Verified | taps Publish | refused: "Get verified first" with a link to Profile; nothing public |
| CP-03 | invalid fields (empty activity, activity over 60 chars, about under 20 or over 600, empty area) | Save draft | nothing saves; field errors; entries stay |
| CP-04 | area text containing a house/flat number, street word, or 6-digit pincode (e.g. "Flat 4B, 12 MG Road", "560001") | Save draft | rejected: "Use your area or city only, not a street address" |
| CP-05 | any text mentioning a child's name from the coach's roster | Save or Publish | rejected: "Do not name children on this page" |
| CP-06 | a saved, complete draft and a Verified coach | taps Publish | status "Shared"; a link with a random token; preview shows exactly what parents will see |
| CP-07 | a Shared page | anyone (signed out) opens the link or calls the public read | sees only: activity, about, age group, area, price note, coach name; nothing else (no phone, email, user id, roster, notes, children) |
| CP-08 | a wrong or unpublished token | public read | nothing returned, same response as unknown (no oracle) |
| CP-09 | a Shared page | coach taps Unpublish | link stops working at once; draft kept; Publish again keeps the same token only if the coach chooses "same link", otherwise a new token (recommended: new token each publish) |
| CP-10 | coach's verification is revoked or rejected | next read | page becomes Off automatically; public read returns nothing |
| CP-11 | another coach or another academy | reads or changes this page by screen or direct call | refused; no function takes a user id |
| CP-12 | save or publish fails (offline/server) | tap | plain retry message; entries kept; success never shown early; double tap creates one result |
| CP-13 | Coach page | opened | the field reads "Activity", not "Sport". The C1.3 Listing label is NOT changed here: its locked acceptance test names "Sport"; renaming needs a contract-branch change |
| CP-14 | Preview | opened | creates no public record |

## Agents may decide alone
Field limits, layout, share text wording, token format.
## Must ask the founder if
Anything would make the page discoverable (directory, search), show a child or exact address, or need a paid service.
## Tests
Unit `tests/coach-page.test.ts` (rules); disposable-database `tests/coach-page-database.test.ts` (CP-02, 07, 08, 09, 10, 11); component `tests/component/coach-page.test.tsx`; e2e `e2e/coach-page.spec.ts` where the fixture backend allows. Hosted `parentplus-dev` application of the candidate SQL: NOT DONE (needs recorded, additive run; see checkpoint).

## V6 update, 5 Dec 2026 (P69, lane L6, after G6 review P66). AI-drafted, not separately approved.
- R-K3 "everywhere" (S-08 D3): the database refuses a roster child's name on the page (whole word, case-insensitive, full name or any part of two or more letters, any child of an academy the owner owns) with 22023 "Do not name children on this page", even on a direct API call. Checked only when page text is written, so unpublishing is never blocked. Candidate `202612051550_class_page_child_names.sql`.
- Scenario N3: nine digits are not a phone number (app and database); 10 or more digits stay refused, with or without separators and in any script; "+" followed by 7 or more digits stays refused.
- S-07 T6: the blocked-share message is "Get verified first, then you can share a page. You can preview now."
Tests: `testing/v4/db/l6/class-page-names.test.ts` (4, disposable DB), `testing/v4/unit/l6/growth-scenarios.test.ts`, `testing/v4/unit/classpage/S-07`.
