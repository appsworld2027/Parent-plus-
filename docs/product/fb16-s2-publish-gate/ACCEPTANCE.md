# FB16 stage S2: coach verification hidden, no verification gate on publishing (16 Dec 2026)

Status: contract drafted by AI (Dev, lane S2) from `docs/product/fb16-account-setup/ACCEPTANCE.md` decisions FB16-D3 and FB16-D5 (founder decisions). Wording of the criteria is AI-drafted and **not separately approved**. Parent: `v4plus/fb16-integration`. Row groups: **S2a** database (this PR), **S2b** client and menu label.

## What changes, in plain English
Until now a coach page could only be published, and only be read by the public, while the coach's profile was "verified". Verification is parked (D3), so that gate goes. Everything else stays shut: guests read only the published snapshot of a shared page; no child data, contact or address; only the owner writes; the e-mail check stays; unpublish works.

## Criteria
| ID | Criterion | Row group | Test |
|---|---|---|---|
| FB16-S2-01 | A coach whose profile is not Verified (draft, rejected, or no profile row yet) can save, draft and publish a page; the token and slug reads, FAQ, batches and visitor request work; `get_my_coach_page().eligible` is true. | S2a | `tests/v4plus/fb16-s2-publish-db.test.ts` |
| FB16-S2-02 | Losing Verified (verified then rejected) no longer switches the page off: token, snapshot and public read stay. | S2a | same |
| FB16-S2-03 | Fail-closed paths stay closed: anon and a stranger cannot publish or write; an unconfirmed e-mail is refused (42501); an unknown token or slug and a never-published page read as nothing; the guest page keeps its field whitelist; unpublish still drops token and snapshot; no EXECUTE grant changes. | S2a | same |
| FB16-S2-04 | The coach menu item reads "Profile", not "Profile and verification". | S2b | `tests/menuRows.test.ts` |
| FB16-S2-05 | The page screen no longer blocks sharing with "Get verified first" and shows no verification reason; blockers are only content problems. | S2b | `tests/coach-page.test.ts`, component test |

## Decisions and residual risk
- A never-profiled coach: `save_coach_page` and `ensure_coach_page_draft` create an EMPTY private draft `provider_profiles` row (the page tables reference it). Nothing public; the verification code stays for later.
- Guest `coach_name` is empty until stage S3 gives the lean profile a name (display only).
- Locked specs that may pin the old rule are listed for the orchestrator (contract PR), not edited: `e2e/acceptance/provider-profile-verification.spec.ts`.
- Old DB tests that apply only older candidates (for example `tests/v4plus/page-token-path-db.test.ts` "losing Verified takes the page down") describe history, not the applied state after S2.
- Hosted apply on `parentplus-dev` only by the orchestrator, strict policy (checkpoint first, parts a, b, c in order, read-back).
