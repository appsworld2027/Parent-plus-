# Feature Contract: Flexible fee plans, coach-unwell notice, My Week (Coach Plus item 8)

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

Status: AI-drafted under founder direction of 29 Nov 2026; recommended options taken; not separately approved. Slug `coach-plus-week-fees-unwell`.
Candidates 015-021 reviewed (see "Candidate review"): they are disposable-test candidates, not applied. Nothing here depends on them being live.

## Candidate review (015-021, read 29 Nov)
015 foundation: workspaces, memberships, links (tables only, no public API). 016 authorization kernel. 017 roster transactions. 018 staff lifecycle. 019 attendance. 020 feedback. 021 learning context. Conclusion: multi-academy membership (2.1-F1) exists only as these unapplied candidates; the live app loads ONE academy per owner (`academies.owner_id`). So My Week is built on a `WeekSource` interface: the live source returns the one owned academy; the multi-academy source is a stand-in until 015-018 are activated (founder-gated). No candidate is applied or modified.

## Why
(1) Coaches charge in different ways (monthly, per class, term, sibling discount); (2) when the coach is unwell, every affected family must hear it with a next step; (3) a coach working at several academies needs one weekly view without mixing academy data.

## Options (recommended = taken)
| Topic | Choice |
|---|---|
| Fee plans | A: pure calculator that proposes an amount from a plan (monthly / per class x classes in month / term / sibling discount %), coach confirms, then it uses the EXISTING invoice and batch-fee paths. No new table, no invoice change (**recommended**). B: new plan tables with versions (later; needs migration). |
| Unwell | A: coach picks a date; every upcoming scheduled class that day is shown; one notice per batch is composed with a next action; sending reuses the existing family notice path and class cancel (**recommended**). B: auto-send (no: coach reviews first). |
| My Week | A: pure aggregator over `WeekSource`; each item tagged by academy; per-academy data never merged; no student detail (**recommended**). |
This CHANGES requirement 2.1-F1 (My Week shows several academies in one view; 2.1-F1 said "each screen shows only the chosen one"). Logged in `docs/product/coach-plus/DECISIONS_LOG.md`. Each academy's classes are listed only as name, time, batch; no student, fee or note data crosses.

## Acceptance criteria
| ID | Given | When | Then |
|---|---|---|---|
| FP-01 | plan monthly 1500 | calculate | 1500 per month |
| FP-02 | per-class 200 and 9 non-cancelled classes in the month | calculate | 1800; cancelled classes excluded |
| FP-03 | term plan 4500 over 3 months | calculate month | 1500; rounding remainder goes to the first month so the sum is exact |
| FP-04 | sibling discount 10% and a second child | calculate | 90% of the amount, rounded to whole paise-safe rupees; first child full price |
| FP-05 | negative, zero, non-numeric, above 10 lakh, or discount over 50% or below 0 | calculate | rejected with a plain message; nothing proposed |
| FP-06 | proposal shown | coach cancels | nothing changes; invoices untouched |
| UN-01 | a date with scheduled classes | coach opens Unwell | lists those classes; none for a past date or already cancelled ones |
| UN-02 | selected classes | preview | one notice per batch: states the class is off, who to contact, and a next action ("We will share a make-up date; reply to this message if you need anything") |
| UN-03 | notice composed | coach confirms | classes are cancelled via the existing path and NOTHING is sent (V4 S-33, 5 Dec 2026, replaces "notices sent at confirm"); each batch notice is then held with its own "Send notice to families of <batch>" button and goes once, in the app only (same key on retry); a failed send keeps the button and success is not claimed; sent classes flip to notice state "sent" (`mark_class_notice_sent`). "I cannot teach today" reviews today in one tap. AI-drafted from the v4 prototype, not separately approved |
| UN-04 | no classes that day | open | "No classes that day." and no notice |
| UN-05 | reason text | compose | reason is optional, 200 chars max; never contains health details beyond the coach's own words, and the default wording says only "unwell" |
| UN-06 | child's notes or safety notes exist | compose | none appears in the notice |
| MW-01 | one academy | open My Week | 7 days from the chosen start, classes sorted by time, tagged with the academy |
| MW-02 | two academies with classes at the same time | open | both shown, flagged "clash" with each academy name; nothing merged |
| MW-03 | cancelled class | open | shown as cancelled, not hidden |
| MW-04 | an academy's load fails | open | that academy shows "could not load, retry"; other academies still show; never an empty week that looks real |
| MW-05 | another user's academy | any | never returned (the source only returns academies the signed-in user belongs to) |
| MW-06 | empty week | open | "No classes this week." |

## Out (NOT BUILT this slice)
Fee plan storage/versions/effective dates; automatic invoices from plans; live multi-academy membership (needs candidates 015-018 activated by the founder); notices to parents of other academies.
## Tests
`tests/fee-plans.test.ts`, `tests/unwell-notice.test.ts`, `tests/my-week.test.ts`, component tests for the three cards. Hosted DB: none touched.
