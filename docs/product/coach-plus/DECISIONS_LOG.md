# Coach Plus decisions log (AI-drafted under founder direction of 29 Nov 2026; reversible)
| Date | Decision | Why | Where |
|---|---|---|---|
| 29 Nov | Quick start = one form (class name, time today, up to 12 children) creating batch, children, today's class; class length fixed at 1 hour | Shortest path to a first marked class; reuses existing save functions, no database change | slice A |
| 29 Nov | Class safety card reads only `student_safety_notes` (coach-only table); a failed read warns instead of hiding | Safety: silence must never mean "no allergies" | slice A |
| 29 Nov | Teaching path built in parts: pure rules + `PathDrafter` interface with template stand-in first; screen and database after. Parent sees only the latest approved version | Works with no AI key or cost; visibility rule proven before any storage exists | slice B |
