import csv, os
os.chdir('/home/claude/qa-q20'); RUN = 'testing/2026-12-06/Q18-B'
S = lambda n: f'{RUN}/screenshots/{n}.png'
U, V, C, A, P, T = 'Usability and flow', 'Visual and prototype parity', 'Content and wording', 'Accessibility', 'Performance and reliability', 'Trust, privacy and safety'
N = 'no issue found'
R = []
def add(tid, screen, cat, remark, sug='', imp='', eff='', ev=''):
    R.append(dict(test_id=tid, screen=screen, remark_category=cat, remark=remark, suggestion=sug, impact=imp, effort=eff, remark_evidence=ev, remark_by='Claude Code Q20'))
sc = [
 ('core-roster-Q20', 'Students list', S('Q20-EXP-tab-Students--phone'), [
  (U, 'Search needs a separate Search tap; typing alone does not filter, which feels slow on a phone.', 'Filter as the coach types (debounced) and drop the Search button.', 'Medium', 'Small'),
  (V, 'Layout matches v4 order (search, chips, rows, actions). Duplicate "Ria Test" rows look identical apart from "No batches yet".', 'Show a short disambiguator (age or record id) when two active children share a name.', 'Medium', 'Small'),
  (C, '"5 children · 1 batch" counts the duplicate without any warning.', N, '', ''),
  (A, N, '', '', ''),
  (P, 'Roster loads in about 2-3 s after a tab switch on the preview; no errors.', N, '', ''),
  (T, 'A second "Ria Test" was saved without any same-name warning (rule 3: warn, never merge).', 'Warn on save when an active child has the same name, and let the coach confirm.', 'High', 'Small')]),
 ('core-roster-Q20', 'Add a student', S('core-roster-Q20--empty-name'), [
  (U, 'Student name silently stops at 100 characters; no counter shows the limit.', 'Show "n/100" under the field.', 'Low', 'Small'),
  (V, N, '', '', ''),
  (C, 'Invalid guardian email without a name gives "Enter the guardian name with their contact details." which does not mention the email problem.', 'Validate each guardian field on its own and name the field at fault.', 'Medium', 'Small'),
  (A, 'Batch choice is rendered as text "[ ] Pinch pots" rather than a real checkbox look.', 'Use a checkbox control with a visible tick and accessible checked state.', 'Medium', 'Small'),
  (P, 'Double click on Save student wrote once.', N, '', ''),
  (T, '"This does not create a parent account or send an invitation" is clear and reassuring.', N, '', '')]),
 ('pause-resume-Q20', 'Student detail: pause, leave, archive', S('pause-resume-Q20--paused'), [
  (U, 'An open Pause form stays open when the coach goes back and opens another child (seen Aarav -> Kiara).', 'Reset per-child forms when the student changes.', 'Medium', 'Small'),
  (V, 'Very long page: enrolment actions, parent connection, consent, safety, photo, cards all on one scroll.', 'Group into tabs or collapsible sections as in v4 student view.', 'Medium', 'Medium'),
  (C, 'After a future leave date the row still says "Active · From 2026-12-06" with no end date, although the copy promises it "can be undone".', 'Show "Leaves after 31 Dec" with an Undo action.', 'High', 'Small'),
  (A, 'Button accessible names ("Pause Aarav Test in Pinch pots") differ from visible text ("Pause"): fine for screen readers, but voice control users must say the long name.', 'Start accessible names with the visible word.', 'Low', 'Small'),
  (P, 'Pause, resume, leave, archive each wrote once on double tap.', N, '', ''),
  (T, 'Archive message states "Parent access is off and history is kept"; restore says revoked invites stay revoked. Clear.', N, '', '')]),
 ('restore-archived-Q20', 'Archived list and restore', S('restore-archived-SC-004--archived-list'), [
  (U, 'After archiving, the Students tab could not be tapped until the toast was dismissed (click timed out in the run).', 'Keep the tab bar above toasts or auto-dismiss success toasts.', 'Medium', 'Small'),
  (V, N, '', '', ''), (C, N, '', '', ''), (A, N, '', '', ''), (P, N, '', '', ''), (T, N, '', '', '')]),
 ('coach-w1-families-Q20', 'Families list', S('Q20-SCR-families--desk'), [
  (U, 'Invited and Not invited children both show "Invite ›"; the coach cannot tell resend from first invite.', 'Show "Resend ›" or "View invite ›" for Invited.', 'Low', 'Small'),
  (V, 'Matches v4 "Families connected", ring with N/M and sections. At 1280x800 the phone frame is clipped at the top with a white bar.', 'Centre the frame vertically or scale it to the viewport height.', 'Low', 'Small'),
  (C, N, '', '', ''), (A, N, '', '', ''), (P, 'List refreshes correctly after invite and approve.', N, '', ''),
  (T, '"Updates are only visible inside Parent Plus." stated up front.', N, '', '')]),
 ('coach-w1-families-Q20', 'Family detail: invite and approve', S('coach-w1-families-SC-002--approved'), [
  (U, 'Create Parent invitation and Approve stay disabled until a checkbox is ticked, with no hint why.', 'Show "Tick the check above first" when the disabled button is tapped.', 'Medium', 'Small'),
  (V, 'v4 invite shows a WhatsApp message preview and status steps; built screen shows a 64-character code to copy.', 'Show the v4 message preview with the link (no child content).', 'Medium', 'Medium'),
  (C, 'Header stays "Not invited" after creating the invite and "Pending approval" after approving, while the footer says "This family is not connected".', 'Refresh the header and footer from the same state as the list.', 'High', 'Small'),
  (A, 'Visible checkbox text and its accessible name differ ("I verified this guardian and child match." vs "...match for Ria Test").', 'Keep names aligned.', 'Low', 'Small'),
  (P, N, '', '', ''),
  (T, 'Approval card shows guardian verified email and both child names before approval; single use, 48 h expiry stated.', N, '', '')]),
 ('coach-w1-families-Q20', 'Parent: Connect your coach', S('coach-w1-families-SC-002--review'), [
  (U, 'Parent must choose the child before the code can be reviewed; order (child, then code) is clear.', N, '', ''),
  (V, N, '', '', ''),
  (C, 'Wrong code message is long and covers several cases at once.', 'Split: "This code is not valid or has expired. Ask your coach for a new one."', 'Low', 'Small'),
  (A, N, '', '', ''), (P, N, '', '', ''),
  (T, 'Preview "Coach student: Ria Test -> Your child: Ria Test" before requesting, then waits for coach approval. Good.', N, '', '')]),
 ('core-fees-Q20', 'Fees tab', S('core-fees-Q20--fees-tab'), [
  (U, 'Month chips Nov, Dec, Jan with Dec selected (QA-DEF-507 still reproduces vs v4 Oct, Nov, Dec). "Review all overdue follow-ups" did nothing visible when nothing is overdue.', 'Disable or hide the button with "Nothing overdue" when the count is 0.', 'Medium', 'Small'),
  (V, 'Header totals "Rs 0 of Rs 4,500" lag one load behind after a credit note until refreshed.', N, '', ''),
  (C, '"Overdue (this month)" next to filter "Overdue · all months" is confusing.', 'Use one overdue figure and label the scope once.', 'Low', 'Small'),
  (A, N, '', '', ''),
  (P, 'Sign-in to Fees took 2.4 s usually, once 22 s (backend slow); a payment confirm then stayed in the busy state over 5 s but saved.', 'Show "Still saving…" after 3 s.', 'Medium', 'Small'),
  (T, '"A record of money received outside the app. Coach Plus takes no payment." is clear.', N, '', '')]),
 ('coach-w3-money-Q20', 'Fee plan and payment details', S('coach-w3-money-SC-028--feeplan-before'), [
  (U, 'Fee plan first shows "Add a batch before setting a fee plan." for a moment although a batch exists.', 'Show a loading line until batches load.', 'Medium', 'Small'),
  (V, N, '', '', ''),
  (C, 'Invalid UPI ids (empty, no @, space, a@b, injected &am=) all get "Enter a valid UPI id such as name@bank." Good.', N, '', ''),
  (A, N, '', '', ''),
  (P, 'Once (first run, parallel load) a valid UPI save showed "Not saved" while the server had saved it (request aborted client-side); not reproduced on 2 retries.', 'On a failed save, re-read the saved value before saying Not saved.', 'Medium', 'Small'),
  (T, '"Families pay you directly by UPI. We never hold the money." clear.', N, '', '')]),
 ('fee-receipts-Q20', 'Invoice detail: receipts, reversal, credit, dispute', S('coach-w3-money-SC-013--credit-saved'), [
  (U, 'Payment amount errors appear in a toast at the top, away from the field; credit-note errors appear inline. Inconsistent.', 'Show payment errors inline under Amount like the credit note.', 'Medium', 'Small'),
  (V, 'v4 UPI view has a coach block "You check your bank / Confirm receipt"; it only appears when a parent claim exists, which can never happen today (QA-DEF-2001).', N, '', ''),
  (C, 'Receipt lines show raw times "Recorded 2026-12-06T04:00:37.712283+00:00".', 'Show "6 Dec, 9:30 am" in Asia/Kolkata.', 'Medium', 'Small'),
  (A, N, '', '', ''),
  (P, 'After a credit note the UPI card still offered Rs 1,500 (balance Rs 1,300) until the invoice was reopened.', 'Reload the payment target after any money change.', 'High', 'Small'),
  (T, '"Pay by UPI · Rs 0 due" card stays visible on a paid invoice (with "Nothing is due.").', 'Hide the pay card when nothing is due.', 'Low', 'Small')]),
 ('coach-w3-money-Q20', 'Monthly invoices and reconciliation', S('coach-w3-money-Q20--reconciliation'), [
  (U, 'Create monthly invoices preselects next month (Jan) on 6 Dec; easy to invoice the wrong month.', 'Preselect the current month until the 10th, or ask.', 'Medium', 'Small'),
  (V, N, '', '', ''),
  (C, 'Confirm dialog states month, count and total and "No payment request is sent." Good.', N, '', ''),
  (A, N, '', '', ''), (P, 'Double confirm created no duplicates.', N, '', ''), (T, N, '', '', '')]),
 ('needs-you-fees-overdue-Q20', 'Today: Needs you', S('Q20-EXP-tab-Today--phone'), [
  (U, 'No overdue fee item could be shown (invoices due 10 Dec, run on 6 Dec); "Needs you" lists feedback items only.', N, '', ''),
  (V, N, '', '', ''),
  (C, '"0 connected guardians" / "1 connected guardians" plural not adjusted.', 'Use "1 connected guardian".', 'Low', 'Small'),
  (A, 'Menu button accessible name is "Open support and diagnostics" although it opens the full menu.', 'Name it "Open menu".', 'Medium', 'Small'),
  (P, 'My week card loaded (QA-DEF-201 not seen in this run).', N, '', ''), (T, N, '', '', '')]),
]
for tid, screen, ev, items in sc:
    assert os.path.exists(ev), ev
    for cat, rem, sug, imp, eff in items:
        add(tid, screen, cat, rem, '' if sug == N else sug, imp, eff, ev)
with open(f'{RUN}/REMARKS.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(R[0].keys())); w.writeheader(); w.writerows(R)
print(len(R))
