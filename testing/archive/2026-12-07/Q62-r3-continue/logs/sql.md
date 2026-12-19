# Read-only SQL (project zcgcnycnanqkbdlwojln, SELECT only, scoped to academy 227e1005-8ea4-4bbc-864e-b2cd4b8b84fd = "Fictional R3 Q62 Studio")
1. class_sessions grouped by status: cancelled 2 (both with cancel_reason), scheduled 8, no duplicate (batch, starts_at) slot, none orphaned from batches.
2. Columns of batch_announcements / announcement_deliveries / attendance / academy_holidays (information_schema).
3. Integrity counts: batch_announcements 2 rows, 0 wrong academy, 0 orphan batch; announcement_deliveries 1 row, 0 orphan; academy_holidays 1 row; attendance 0 rows then; class_sessions 10 rows, 0 orphan.
4. After the lane's actions: sessions with attendance or cancelled: 7 Dec 23:00 IST attendance_revision 1 with 3 attendance rows, all in this academy; 9 Dec cancelled "Lost response test (fictional Q62)"; 10 Dec "Rain"; 12 Dec "Hall closed"; 14 Dec "Lost response retry".
5. batch_announcements after the lost-response reminder test: exactly one row "Reminder: Sunrise Under-10 class Fri 11 Dec at 10:30" (created 17:24:36 UTC) although the first answer was aborted and the retry got 409; older rows: reminder 14:18, class update (cancel notice) 14:30 with 1 delivery.
6. academy_holidays after add/remove of 2027-01-26 and the many/empty test: only 2026-12-25 "Christmas (fictional Q62)" remains.
7. After Restore of the 14 Dec class: status scheduled, cancel_reason null, one row for that slot.
8. After concurrent reminder test: two rows for 'Reminder ... Fri 11 Dec at 12:00' created 17:30:47.633 and 17:30:47.651 UTC.
9. Concurrent announcement test: two identical batch_announcements rows for 'Concurrent announcement test (fictional Q62) 1' created 8 ms apart (23:23:40.302 and .310 UTC).
