# Coach Plus decisions log (AI-drafted under founder direction of 29 Nov 2026; reversible)
| Date | Decision | Why | Where |
|---|---|---|---|
| 29 Nov | Quick start = one form (class name, time today, up to 12 children) creating batch, children, today's class; class length fixed at 1 hour | Shortest path to a first marked class; reuses existing save functions, no database change | slice A |
| 29 Nov | Class safety card reads only `student_safety_notes` (coach-only table); a failed read warns instead of hiding | Safety: silence must never mean "no allergies" | slice A |
| 29 Nov | Teaching path built in parts: pure rules + `PathDrafter` interface with template stand-in first; screen and database after. Parent sees only the latest approved version | Works with no AI key or cost; visibility rule proven before any storage exists | slice B |
| 29 Nov | Slice C D-C1: kit appears only after attendance is saved (not during marking) | Keeps "nobody present without the coach's save" trivially true; one extra screen state | slice C |
| 29 Nov | D-C2: spotlight children come from children saved present/late in this class, 3 max, reusing pickSpotlight | Reuse, no new ranking; absent children cannot be noticed | slice C |
| 29 Nov | D-C3: quick taps become private recorded observations per child (existing save_observation RPC), no new table | No database change; coach-only by existing rules | slice C |
| 29 Nov | D-C4: group text has class name, date, present count, optional topic; never a child's name; name-guard blocks Share if a roster name appears (whole words, 3+ letter name parts, whole academy; revised after independent review) | Safer than trusting the coach/AI; false positives are fixable by editing | slice C |
| 29 Nov | D-C5: AI is an interface (`UpdateDrafter`) with a template stand-in; failure leaves a manual box | No key or paid service needed; matches rule "AI only drafts" | slice C |
| 29 Nov | D-C6: share = `wa.me/?text=` link (no number), 500 character limit; app never sends | Reuses WhatsApp link pattern; coach chooses the group in WhatsApp | slice C |
