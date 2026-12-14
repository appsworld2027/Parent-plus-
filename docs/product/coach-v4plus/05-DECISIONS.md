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
| D-V4P-L3-01 | 14 Dec 2026 | Reusing an approved plan on another batch (11.11) | **A: the copy lands as a draft on the target class; the coach approves it there** · B: copy lands already approved (one tap less, but an unseen plan would count as approved) | PROVISIONAL (P129, lane L3) |
| D-V4P-L3-02 | 14 Dec 2026 | "Return to original V4 look" (2.10) | **A: stored as `prefs.originalLook`; personalised choices are kept so "Use my personalised look" brings them back** · B: wipe the persona (loses the coach's choices) | PROVISIONAL (P129, lane L3) |
| D-V4P-L3-03 | 14 Dec 2026 | What the settings screen edits in W2 (prototype route 'settings') | **A: name, main subject, coach type, avatar presentation and prop, theme, original look; language shown as English (D-V4P-11); skin tone, teaching style, "also teaches", age group and teaching mode wait for their requirements** · B: every prototype field now (no storage contract for the rest yet) | PROVISIONAL (P129, lane L3) |
| D-V4P-L3-04 | 14 Dec 2026 | Where card dismissals (3.13) are stored | **A: `coach_persona.prefs.dismissed` (at most 20, expired ones dropped; no new table)** · B: a new behaviour table | PROVISIONAL (P129, lane L3) |

Conflicts with V4 records: D-V4P-03 and D-V4P-13 keep the stricter V4 rule (CP contract, A8) until the founder decides.
