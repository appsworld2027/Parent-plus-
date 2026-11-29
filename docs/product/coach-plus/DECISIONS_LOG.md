# Coach Plus decisions log (AI-drafted under founder direction of 29 Nov 2026; reversible)
| Date | Decision | Why | Where |
|---|---|---|---|
| 29 Nov | Quick start = one form (class name, time today, up to 12 children) creating batch, children, today's class; class length fixed at 1 hour | Shortest path to a first marked class; reuses existing save functions, no database change | slice A |
| 29 Nov | Class safety card reads only `student_safety_notes` (coach-only table); a failed read warns instead of hiding | Safety: silence must never mean "no allergies" | slice A |
| 29 Nov | Teaching path built in parts: pure rules + `PathDrafter` interface with template stand-in first; screen and database after. Parent sees only the latest approved version | Works with no AI key or cost; visibility rule proven before any storage exists | slice B |
| 29 Nov | Coach-shared page is a separate additive table `coach_pages` with unlisted random-token link; C1.3 listing stays private; area-only location, no children, off by default, needs Verified profile, auto-unpublish on unverify; listing label "Sport" becomes "Activity" (column unchanged) | Different visibility from C1.3 (D-03); nothing becomes discoverable | item 6 (P4) |
| 29 Nov | Fee plans v1 = calculator feeding existing batch fee/invoice paths; no plan tables yet | No database change; keeps invoice contracts intact | item 8 (P4) |
| 29 Nov | CHANGES 2.1-F1: My Week shows several academies in one weekly view (tagged, never merged, no student data). Live app has one academy per owner; multi-academy source is a stand-in until candidates 015-018 are activated | Coaches who work at several academies need one week; academy data stays separate | item 8 (P4) |
| 29 Nov | Coach-unwell notice reuses existing cancel + family notice path; one notice per batch with a next action; coach reviews before sending | Every coach action that affects families reaches families, with a next step | item 8 (P4) |
