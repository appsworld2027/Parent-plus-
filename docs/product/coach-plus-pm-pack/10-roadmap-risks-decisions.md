# 10 Roadmap, metrics, risks, decisions

## 1. Roadmap (indicative; matches `docs/product/BUILD_PLAN.md`)
| Wave | Theme | Outcome |
|---|---|---|
| 0 | Foundations | privacy gate, content-free push, hygiene |
| 1 | Voice feedback + minimum parent receive | speak, split, approve, parent sees |
| 2 | Daily loop | Today, attendance, one-minute class, families ring, held updates, messages |
| 3 | Money | UPI link, tutor confirms, corrections, reminders |
| 4 | Business rules | trials, seats, waitlist, staff, sign-in, My Week |
| 5 | Tutor extras | path, cards, portfolio, packs, workshops, reports |
| 6 | Hardening | support, cases, audit, export, closure, accessibility |
Then: Parent side, pilot with 5 to 10 home tutors, iterate.

## 2. Metrics and events
North star: weekly children with an approved update seen by a parent.
Supporting: minutes per class to feedback (target about 1); coach weekly active; connected ring %; held-update age; edit rate of voice drafts; trial to enrol %; invoices confirmed on time.
Events carry ids and counts only: `class_saved`, `voice_recorded`, `voice_approved`, `update_published`, `update_seen`, `family_connected`, `trial_requested`, `trial_enrolled`, `receipt_confirmed`. No text or names.

## 3. Risk register
| Risk | Impact | Mitigation |
|---|---|---|
| Parents do not install or connect (content in-app only) | Core loop dead | Ring, one-tap invite, held updates, parent preview, content-free push |
| Voice splitter leaks across children | Trust and legal | Rule-based, unassigned, guard, eval set, zero-leak target |
| Free transcription quality or limits | Frustration | Adapter, retry/type fallback, paid option built off |
| Coach never approves | No value | Short review, edit rate tracking, reminders |
| Parent consent text not reviewed | Legal | DEBT-19 closes before real families |
| UPI misunderstandings | Money disputes | Records only; tutor confirms; wording clear |
| Scope creep from v3 ideas | Late | Slice rule: reuse built; priority M first |
| Android push needs a key | No push on Android | Parked; in-app inbox covers |

## 4. Decisions
Founder decisions are in `01-vision-strategy.md` section 3. Open items default as below; override only with a founder decision.
| ID | Decision | Default | Status |
|---|---|---|---|
| D-07 | Trial accept holds seat | 48 hours | Default |
| D-15 | Admin may correct attendance | No | Default |
| D-23 | Overpayment | Refuse and explain | Default |
| D-27 | Update and message retention | Open | Open |
| DEBT-17 | Free transcription provider and key | Fake transcriber in build | Parked |
| DEBT-18 | Other WhatsApp messages naming a child | Allowed list in R-G2 | Parked |
| DEBT-19 | Lawyer-reviewed parent consent | Before real families | Parked |
