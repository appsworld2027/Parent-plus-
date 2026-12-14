# Coach Plus V4+ — Decision log

Rule (AGENTS.md A5, C11): product decisions are taken as PROVISIONAL with the recommended option, recorded here and in the founder report, and reversible. Items marked FOUNDER need the founder because they touch privacy, money or something public.

| ID | Date | Decision | Options (recommended first) | Status |
|---|---|---|---|---|
| D-V4P-01 | 13 Dec 2026 | Root branch for V4+ | **A: `v4plus/development` from `MM/development`, wave branches under it** · B: work directly on MM/development | Founder-directed (chat, 13 Dec) |
| D-V4P-02 | 13 Dec 2026 | How V4+ ships beside V4 | **A: flag `personalisedSpace`, off by default until G+1, then on for new coaches** · B: replace V4 Today at once (breaks locked tests) | PROVISIONAL |
| D-V4P-03 | 13 Dec 2026 | Public page address and search indexing | **A: keep the unlisted random-token link and `noindex` (founder D-03 kept public listing out)** · B: readable slug `/c/<name>` + optional Google indexing | FOUNDER (public visibility). Built as A; B needs a founder "yes" |
| D-V4P-04 | 13 Dec 2026 | Avatars | **A: original illustrated SVG library, generic, no likeness** · B: AI-generated portraits from a photo (cost, likeness and consent risk) | PROVISIONAL |
| D-V4P-05 | 13 Dec 2026 | Intelligence method | **A: curated packs + deterministic rules, no LLM** · B: LLM per request (costs money; founder "no budget" 5 Dec) | PROVISIONAL (B rejected under no-budget) |
| D-V4P-06 | 13 Dec 2026 | Physical activity safety | **A: specific exercises only after age band and equipment; supervised flag on every activity** · B: show all exercises with a disclaimer | PROVISIONAL |
| D-V4P-07 | 13 Dec 2026 | Navigation | **A: keep V4 bottom navigation; studios open from Today and Profile** · B: add Insights and Possibilities tabs | PROVISIONAL |
| D-V4P-08 | 13 Dec 2026 | Brochure, card and images | **A: generated on the device (SVG → PNG/PDF) with free libraries; web first** · B: server rendering service | PROVISIONAL |
| D-V4P-09 | 13 Dec 2026 | Enquiries | **A: reuse visitor requests and trials** · B: new enquiry table | PROVISIONAL |
| D-V4P-10 | 13 Dec 2026 | Growth simulator visibility | **A: inside "Possibilities", teaser only after 3 days or 3 opened cards** · B: on Today from day one | PROVISIONAL |
| D-V4P-11 | 13 Dec 2026 | Language | **A: English now, Hindi in P4, keys ready from P0** · B: Hindi from P1 | PROVISIONAL |
| D-V4P-12 | 13 Dec 2026 | Seats on the public page | **A: only if the coach types a seat number; never computed from enrolments** · B: computed from roster (leaks class size) | PROVISIONAL |
| D-V4P-13 | 13 Dec 2026 | Images on the public page and assets | **A: illustrations only in P2; coach photo upload later with no-children confirmation** · B: allow class photos | FOUNDER (child imagery). Built as A |
| D-V4P-14 | 13 Dec 2026 | Coach type for an `admin` (W0 review follow-up; spec 1.05 names only owner and coach) | **A: academy-employed (an admin runs someone else's academy, D-04)** · B: academy owner when the academy has staff | PROVISIONAL (P124) |
| D-V4P-15 | 13 Dec 2026 | Counting non-weekly batches and holiday look-ahead (W0 review follow-ups) | **A: classes a week = occurrences ÷ weeks they span (fortnightly alternating = 1 a week, no rhythm line); holiday conflicts look 90 days ahead** · B: count slots (over-counts) and 28 days only | PROVISIONAL (P124) |
| D-V4P-L7-01 | 14 Dec 2026 | Today class card says "1 classes have an attendance save." (M15 audit 15.02; QA remark Q44) | **A: leave V4 copy unchanged in the audit lane; fix the plural with `e2e/classes.spec.ts` line 53 in one follow-up PR owned by whoever owns that spec** · B: change the copy here (breaks an e2e spec this lane does not own) | PROVISIONAL (P132, lane L7) |
| D-V4P-L7-02 | 14 Dec 2026 | 15.07 contextual coach reminders: the prototype `notifications` screen has opt-in toggles (30 minutes before class, end-of-day feedback, holiday on a class day); V4 has a one-tap family reminder and the Today wrap-up only | **A: register row stays Partial; the toggles need a settings store and a scheduled push, so they become a new task (W3 or W4) with privacy rule "reminders never contain children's details"** · B: mark Done on the existing one-tap reminder | PROVISIONAL (P132, lane L7) |
| D-V4P-L7-03 | 14 Dec 2026 | 15.01 batch registers: ARCHITECTURE section 17 asks for 25-row keyset pages; `RosterScreen` loads every row | **A: criterion met (one register per batch from enrolments), row Done with the scale gap written on it; pagination is a separate roster performance task** · B: add pagination to the live V4 roster screen inside the audit | PROVISIONAL (P132, lane L7) |
| D-V4P-L7-04 | 14 Dec 2026 | 15.04 class close: the prototype `class` screen shows "Prepare feedback" after Finish; V4 `ClassCloseKit` ends at the group update and reaches per-child feedback from Today "Needs you" | **A: keep V4 as is (journey complete, no parallel copy); a button needs `ClassesScreen` wiring, listed as a follow-up for the Today/Schedule owner** · B: add the button now (file outside this lane) | PROVISIONAL (P132, lane L7) |

Conflicts with V4 records: D-V4P-03 and D-V4P-13 keep the stricter V4 rule (CP contract, A8) until the founder decides.
