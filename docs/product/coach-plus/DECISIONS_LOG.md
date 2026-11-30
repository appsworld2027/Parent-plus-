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
| 29 Nov | HOSTED parentplus-dev: applied additive migration `coach_page` (= candidate 202611290040). Validated on a disposable database first; table empty, no real data | Founder standing direction allows additive dev migrations, recorded | checkpoint 2026-11-29-p4-coach-page-week-fees.md |
| 29 Nov | C1.3 Listing keeps its "Sport" label for now: its locked acceptance test names it. New coach page uses "Activity". Renaming needs a contract-branch change | Build PRs must not edit e2e/acceptance | item 6 (P4) |
| 29 Nov | Slice C D-C1: kit appears only after attendance is saved (not during marking) | Keeps "nobody present without the coach's save" trivially true; one extra screen state | slice C |
| 29 Nov | D-C2: spotlight children come from children saved present/late in this class, 3 max, reusing pickSpotlight | Reuse, no new ranking; absent children cannot be noticed | slice C |
| 29 Nov | D-C3: quick taps become private recorded observations per child (existing save_observation RPC), no new table | No database change; coach-only by existing rules | slice C |
| 29 Nov | D-C4: group text has class name, date, present count, optional topic; never a child's name; name-guard blocks Share if a roster name appears (whole words, 3+ letter name parts, whole academy; revised after independent review) | Safer than trusting the coach/AI; false positives are fixable by editing | slice C |
| 29 Nov | D-C5: AI is an interface (`UpdateDrafter`) with a template stand-in; failure leaves a manual box | No key or paid service needed; matches rule "AI only drafts" | slice C |
| 29 Nov | D-C6: share = `wa.me/?text=` link (no number), 500 character limit; app never sends | Reuses WhatsApp link pattern; coach chooses the group in WhatsApp | slice C |
| 29 Nov | Skip Cezar for the Coach Plus build (founder chose option 1) | Default runner needs a paid Codex subscription; Superpowers + independent reviews already cover the need | docs/product/coach-plus/CEZAR_ASSESSMENT.md |

## Open conflicts found by the 30 Nov audit (not decisions)
| Item | Conflict | Recommendation (not yet decided or built) |
|---|---|---|
| D-15 and the attendance assistant | D-15 (founder, 26 Nov): only the coach corrects attendance, with a reason. `assistant_save_attendance` can change saved marks with no reason | Treat as a defect: the assistant saves first marks only |
| D-15 and the owner | In the app the owner is the only coach identity, so owner correction fits today | Define "coach" before more staff roles are added |
| D-30 pilot scope | Open. START_HERE asks for new features behind flags; the audit found no flags | Choose the pilot set before real users |
| 4.2-F1 and rotation | The 7-day "needs feedback" queue can outpace noticing 2 or 3 children per class | Count a child as due only after their turn in the rotation |
