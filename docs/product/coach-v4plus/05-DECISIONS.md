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
| D-V4P-L2-01 | 14 Dec 2026 | Physical safety gate in the studios (P12) | **A: gated until an age group AND at least one equipment item are given; while gated only templates and ideas within the pack's smallest equipment set (ground level) are offered, and Use this plan is disabled** · B: gate on age only | PROVISIONAL (P133, L2) |
| D-V4P-L2-02 | 14 Dec 2026 | Roadmap → teaching path (13.08, 13.10) | **A: one stage per week (theme = stage, "Week n" = timing, plan titles = activities, no signs); a hand draft stays a draft; parents read "This month we explore: …" from approved themes only** · B: replace the whole path with roadmap text including sessions | PROVISIONAL (P133, L2) |
| D-V4P-L2-03 | 14 Dec 2026 | Accepting a curriculum update | **A: offered only; accepting adds a new path version with the same approved stages stamped with the new version (no automatic re-plan)** · B: rebuild the roadmap from the new pack on accept | PROVISIONAL (P133, L2) |
| D-V4P-L2-04 | 14 Dec 2026 | Replace control and removed templates on the roadmap (13.07, 13.05) | **A: "Use the suggested theme for week n" restores the curriculum theme (replace); a row whose template a newer curriculum removed shows "This class plan is no longer in your curriculum…" instead of opening** · B: free-text rename only | PROVISIONAL (P133, L2) |
| D-V4P-L2-05 | 14 Dec 2026 | Page draft prefill wording (8.01, 8.04) | **A: activity "Pack (specialisation)"; about "<Pack> classes [with a focus on <specialisation>]. <pack learn line>" plus the coach's own words only when they pass the text and promise guards; age group "Ages 6 to 8" only when given; area and price empty; general pack leaves everything empty** · B: invent a fuller bio | PROVISIONAL (P133, L2) |
| D-V4P-L2-06 | 14 Dec 2026 | Try This marks | **A: Save, Useful and Tried it keep the idea on screen; Not relevant and "Show me fewer ideas like this" (both = not relevant) move to another** · B: every mark moves on | PROVISIONAL (P133, L2) |

Conflicts with V4 records: D-V4P-03 and D-V4P-13 keep the stricter V4 rule (CP contract, A8) until the founder decides.
