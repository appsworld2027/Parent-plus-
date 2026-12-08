# Read-only SQL (parentplus-dev, project zcgcnycnanqkbdlwojln), scoped to my academy 1b1f2668-05c3-4d97-9aa0-643d342902a5 ("Fictional R3 Q53 Studio")
1. `select count(*) from class_sessions where academy_id=...` -> 2 (after first two classes).
2. batch_announcements join announcement_deliveries (body, length, deliveries): 10 rows; each class notice / announcement has 1 delivery (1 connected guardian); the class reminder (post_batch_announcement) has 0 delivery rows.
3. class_sessions after cancel/restore/override/holiday: restored class status scheduled with cancel_reason null; override class instructor 'Override Instructor Test' (class), batch instructor 'Anil Instructor Test' (batches.instructor); Saturday cancelled with reason; 10 Dec cancelled reason 'Holiday'.
4. academy_holidays: 4 boundary holidays remain (2000-01-01, 2026-11-29, 2028-02-29, 2100-12-31); 2026-12-10 holiday removed, its class stays cancelled.
