# Q39 expert remarks: 6 categories per screen visited (round 2, lane RA2).
import csv
D = 'testing/2026-12-06/Q18-R2-A2/'; S = D + 'screenshots/'; BY = 'Claude Code Q39'
R = []
def screen(tid, name, shot, items):
    for cat, remark, sug, imp, eff in items: R.append([tid, name, cat, remark, sug, imp, eff, S + shot, BY])
screen('core-classes-attendance-X-009', 'Coach Schedule > Add a class (Class details)', 'core-classes-attendance-X-009--05-date-20270229.png', [
 ('Usability and flow', 'An invalid date or time only raises a toast at the top ("Enter dates as YYYY-MM-DD and times as HH:MM."); the field itself is not marked, and the native picker silently blanks values such as 2027-02-29 or 24:00, so the coach cannot see what was wrong.', 'Mark the offending field in red with the message under it and keep the typed text.', 'Medium', 'Small'),
 ('Visual and prototype parity', 'Labels say "(YYYY-MM-DD)" and "(HH:MM, 24 hour)" but the web picker shows mm/dd/yyyy and 04:30 PM (12-hour), unlike the v4 form.', 'Drop the format hint from the label when a native picker is used, or force a 24-hour/ISO display.', 'Medium', 'Small'),
 ('Content and wording', 'Format help contradicts what the coach sees (12-hour picker vs "24 hour" label).', 'Use "Start time" with the picker, and show "Times are in Asia/Kolkata" once.', 'Low', 'Small'),
 ('Accessibility', 'Error is announced in a toast far from the field; no aria-invalid on the field.', 'Add aria-invalid and aria-describedby pointing at an inline error.', 'Medium', 'Small'),
 ('Performance and reliability', 'Location and instructor over 100 characters are cut silently by the input cap (QA-DEF-3401); 101-character values save as 100.', 'Show a live counter and refuse past the limit with a message.', 'Low', 'Small'),
 ('Trust, privacy and safety', 'Script-like text in location/instructor is stored and shown as plain text; no alert executed (dialogs 0).', 'no issue found', 'Low', 'Small')])
screen('core-classes-attendance-X-011', 'Coach Schedule > day list (class cards)', 'core-classes-attendance-X-009--01-loc-101.png', [
 ('Usability and flow', 'Each card repeats four full-width buttons with the batch name and time ("Attendance for Clay Q39 at 10:00", "Edit class...", "Cancel class...", "Remind families..."); the list gets very long with 3+ classes.', 'Use short visible labels (Attendance, Edit, Cancel, Remind) and keep the long text only as the accessible name.', 'Medium', 'Small'),
 ('Visual and prototype parity', 'A 100-character location or instructor wraps into a tall block that pushes actions off screen; v4 truncates with an ellipsis.', 'Truncate to two lines with an ellipsis and show the full text in Edit.', 'Low', 'Small'),
 ('Content and wording', 'Missing attendance lists three identical rows "Clay Q39 · Sun, 6 Dec" with no time, so they cannot be told apart.', 'Add the class time to each Missing attendance row.', 'Medium', 'Small'),
 ('Accessibility', 'Accessible names include batch and time (good); greyed-out buttons during busy state have no busy announcement.', 'Set aria-busy on the list while saving.', 'Low', 'Small'),
 ('Performance and reliability', 'Weekly rhythm shows "Loading…" with a spinner even after the classes error appeared (class_sessions 503: error + Retry at 10 s, spinner still on).', 'Stop the spinner when the load fails and show the Retry once.', 'Low', 'Small'),
 ('Trust, privacy and safety', 'no issue found', 'no issue found', 'Low', 'Small')])
screen('attendance-correction-X-003', 'Coach Schedule > Class attendance with correction box and history', 'Q39-excused-dbl--stepfail.png', [
 ('Usability and flow', 'Tapping a class while its attendance is still loading shows "Please wait for the save to finish." although nothing is being saved.', 'Say "Loading attendance…" and disable taps until loaded.', 'Medium', 'Small'),
 ('Visual and prototype parity', 'Mark chips are lowercase ("present late absent excused") while v4 uses capitalised chips with colour per state.', 'Capitalise and colour the four states as in v4.', 'Low', 'Small'),
 ('Content and wording', 'Correction copy is clear ("1 saved mark will be corrected. Every change is kept in the class history with your reason.").', 'no issue found', 'Low', 'Small'),
 ('Accessibility', 'Radios have names like "Aarav Test: present" (good); the history toggle is a button without aria-expanded.', 'Add aria-expanded to "View attendance history".', 'Low', 'Small'),
 ('Performance and reliability', 'History load failure (503) keeps showing "Loading history…" for 3.5 s before the error; acceptable.', 'no issue found', 'Low', 'Small'),
 ('Trust, privacy and safety', 'Reason text is shown back as plain text; no names or reasons appear in the console on failures (only HTTP status lines).', 'no issue found', 'Low', 'Small')])
screen('cancel-reason-X-003', 'Coach Schedule > Cancel class dialog', 'cancel-reason-X-003--02-reason-2-chars-refused.png', [
 ('Usability and flow', 'The reason box silently stops at 100 characters although the rule allows 300 (QA-DEF-3402).', 'Allow 300 characters (rule) and show a counter.', 'Medium', 'Small'),
 ('Visual and prototype parity', 'Refusal ("Give a reason of at least 3 characters") appears as a top toast while the dialog field is scrolled away.', 'Show the message under the reason field.', 'Medium', 'Small'),
 ('Content and wording', '"3 enrolled students affected. Nothing is sent until you choose to notify..." is clear and honest.', 'no issue found', 'Low', 'Small'),
 ('Accessibility', 'Confirm button is not disabled while the reason is too short; the error is only in the toast.', 'Disable Confirm until valid and link the error to the field.', 'Low', 'Small'),
 ('Performance and reliability', 'Forced 500 and offline: "The class was not cancelled. Your reason is kept on this screen; retry. Reference: PP-..."; retry cancelled once.', 'no issue found', 'Low', 'Small'),
 ('Trust, privacy and safety', '"Send notice to 3 families" counts families that are not connected (QA-DEF-2606, re-seen).', 'Say "Send notice to connected families (0 of 3)".', 'Medium', 'Small')])
screen('schedule-changes-X-016', 'Coach Schedule > Holidays panel and "Mark this day as a holiday?" sheet', 'schedule-changes-X-016--01-holiday-confirm.png', [
 ('Usability and flow', 'Keep classes declines cleanly (no request).', 'no issue found', 'Low', 'Small'),
 ('Visual and prototype parity', 'Bottom sheet matches v4 style.', 'no issue found', 'Low', 'Small'),
 ('Content and wording', '"Families of the affected batches are notified automatically" and the result "Families of 1 batch notified." are shown even when no guardian is connected (same pattern as QA-DEF-1913).', 'Say how many connected guardians will get it, and that others must be told by the coach.', 'Medium', 'Small'),
 ('Accessibility', 'Sheet buttons are large and named; focus is not moved into the sheet.', 'Move focus to the sheet title when it opens.', 'Low', 'Small'),
 ('Performance and reliability', 'Offline: the button greys out and only the global offline banner explains; no "not saved" line near the holiday controls.', 'Add "Holiday not set. You are offline; try again." next to the button.', 'Low', 'Small'),
 ('Trust, privacy and safety', 'Holiday auto-notifies families without a separate send step, unlike single-class cancel (S-34 says nothing is sent until the coach chooses).', 'Use the same "Send notice" step for holidays.', 'Medium', 'Medium')])
screen('class-instructor-X-014', 'Coach Schedule > Edit class (instructor override)', 'class-instructor-X-014--01-forced-500.png', [
 ('Usability and flow', 'After the instructor save fails the form closes, so the typed name is gone; the message says "open Edit class to try again".', 'Keep the form open with the name filled and a Retry button.', 'Medium', 'Small'),
 ('Visual and prototype parity', 'Instructor line on the card matches v4 ("Instructor: ...").', 'no issue found', 'Low', 'Small'),
 ('Content and wording', '"Class saved... The instructor name could not be saved; open Edit class to try again." is honest about the partial save.', 'no issue found', 'Low', 'Small'),
 ('Accessibility', 'Long label "Instructor for this class (optional, leave blank to use the batch\'s)" is read in full each time.', 'Short label "Instructor (optional)" plus helper text.', 'Low', 'Small'),
 ('Performance and reliability', 'Double-click Save class = one save_class_session + one set_class_instructor.', 'no issue found', 'Low', 'Small'),
 ('Trust, privacy and safety', 'no issue found', 'no issue found', 'Low', 'Small')])
screen('schedule-changes-X-017', 'Coach Today (clock shifted, device in another time zone)', 'Q39-clock-dec07-0001ist--today.png', [
 ('Usability and flow', 'Today follows the academy day (Monday 7 Dec at 00:01 IST while the device is still on 6 Dec in Los Angeles).', 'no issue found', 'Low', 'Small'),
 ('Visual and prototype parity', 'Greeting and date header match v4.', 'no issue found', 'Low', 'Small'),
 ('Content and wording', '"Good morning" at 00:01 is odd.', 'Use a neutral greeting between 00:00 and 05:00.', 'Low', 'Small'),
 ('Accessibility', 'no issue found', 'no issue found', 'Low', 'Small'),
 ('Performance and reliability', '"Loading today\'s classes…" still visible 3 s after sign-in.', 'Show cached classes first.', 'Low', 'Medium'),
 ('Trust, privacy and safety', 'no issue found', 'no issue found', 'Low', 'Small')])
if __name__ == '__main__':
    import sys
    extra = sys.argv[1:]
    with open(D + 'REMARKS.csv', 'w', newline='') as f:
        w = csv.writer(f); w.writerow(['test_id','screen','remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']); w.writerows(R)
    print(len(R), 'remarks')
