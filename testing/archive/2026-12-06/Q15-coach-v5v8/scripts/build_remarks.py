#!/usr/bin/env python3
"""Q15 layer-2 expert review: REMARKS.csv (every screen x 6 categories, explicit "no issue found" where none)
and row_remarks.csv (one remark per scenario row, read by build_results.py). Remarks never change tester_status."""
import csv, os
RUN = 'testing/2026-12-06/Q15-coach-v5v8'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SS = RUN + '/screenshots/'; EX = RUN + '/explore/'
BY = 'Claude Code Q15'
U, VIS, CON, A11Y, PERF, TRUST = 'Usability and flow', 'Visual and prototype parity', 'Content and wording', 'Accessibility', 'Performance and reliability', 'Trust, privacy and safety'
CATS = [U, VIS, CON, A11Y, PERF, TRUST]
NI = 'no issue found'

# screen -> (key test_id, evidence, {category: (remark, suggestion, impact, effort) or None})
S = {}
S['Menu (New in v3 + Menu)'] = ('coach-w4-business-Q7-012', EX + 'Q15-EXP-packs-terms-camps--390.png', {
    U: ('Three New-in-v3 rows land on unrelated tabs (Teaching Path and Child cards open Students, Packs/terms/camps opens Fees) and three more open a "Not built yet" page (All coach journeys, Waitlist and seats, Activity history). A coach who taps a promised feature lands somewhere else.', 'Until the views exist, show the honest "Not built yet" page for paths, cards and feetypes too, or hide those rows (QA-DEF-902).', 'High', 'Small'),
    VIS: ('Section order and row text match v4 V.more; extra rows "Families" and "Workshops" sit above "New in v3" (not in v4).', 'Record Families/Workshops placement as a v4 delta in V4_DELTA.md.', 'Low', 'Small'),
    CON: ('Reports subtitle promises "Attendance, enrolment, fees, updates" but the Reports page has attendance only (QA-DEF-1511).', 'Change the subtitle to "Attendance" until the other reports exist.', 'Medium', 'Small'),
    A11Y: None, PERF: ('Opening the menu and a row is instant (under 100 ms, no network).', '', 'Low', 'Small'),
    TRUST: None})
S['Families connected'] = ('coach-w1-families-SC-012', SS + 'coach-w1-families-SC-012--families-after-invite.png', {
    U: ('An empty batch shows "0 of 0 connected" with an amber 0% pill, which reads like a problem.', 'For a batch with no students show "No students yet" and no percentage.', 'Low', 'Small'),
    VIS: ('Close to v4 V.families: ring, per-batch rows, Not connected / Connected lists.', '', 'Low', 'Small'),
    CON: None, A11Y: None, PERF: None,
    TRUST: ('Header line "Updates are only visible inside Parent Plus." is clear and reassuring.', '', 'Low', 'Small')})
S['Family invite'] = ('coach-w1-families-SC-014', SS + 'coach-w1-families-SC-014--invite-screen.png', {
    U: ('Create Parent invitation stays greyed out until a valid email is typed and the check is ticked, with no hint why; the result is a 64-character code the coach must copy and the parent must paste.', 'Show "Enter the guardian email and tick the check" under the button; give a short link or 6-character code the parent can type (QA-DEF-1513, QA-DEF-1514).', 'High', 'Medium'),
    VIS: ('v4 V.invite shows the ready message "Hi! ... invites you to join ... Open this link to connect" with an Open WhatsApp button; the app shows an email field, a checkbox and a code instead.', 'Align with v4 or record the email-bound code as an approved delta.', 'Medium', 'Medium'),
    CON: ('After the invitation is created the status under the child name still reads "Not invited" until you leave the page.', 'Refresh the status line to "Invited" when the invitation is created.', 'Low', 'Small'),
    A11Y: ('Checkbox accessible name "I checked the intended guardian email" differs from the visible text "I checked this guardian email for <child>" (label-content-name mismatch, as QA-DEF-504).', 'Use the visible text as the accessible name.', 'Low', 'Small'),
    PERF: None,
    TRUST: ('Good safety copy: single use, 48 hours, only the entered verified email can claim, "No parent message has been sent".', '', 'Low', 'Small')})
S['What this parent sees (connected family)'] = ('coach-w1-families-SC-014', SS + 'coach-w1-families-SC-014--connected-family-open.png', {
    U: None, VIS: ('Matches v4 V.pview intent: "Only <child>\'s information is shown. Nothing about other families."', '', 'Low', 'Small'),
    CON: None, A11Y: None, PERF: None,
    TRUST: ('"Disconnect parent" is one tap with no visible confirmation step in the first view.', 'Ask "Disconnect <parent>? They stop seeing updates at once." before disconnecting.', 'Medium', 'Small')})
S['Student leaves a batch'] = ('coach-w1-families-SC-011', SS + 'coach-w1-families-SC-011--leave-future10.png', {
    U: ('After saving a leave date the menu answered "Please wait for the save to finish." for more than 2 s although the save message was already shown.', 'Clear the busy state when the save returns.', 'Low', 'Small'),
    VIS: None,
    CON: ('Profile shows an internal id "record 7c7459dd".', 'Hide internal record ids from coaches.', 'Low', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('Leaving today removes the parent link on the coach profile at once, while the parent still sees "Your coach is connected" until the end of the day.', 'Say on the coach side "Parent access ends after <date>" so both views agree.', 'Medium', 'Small')})
S['Fees'] = ('coach-w3-money-SC-028', SS + 'coach-w3-money-SC-028--fees-main.png', {
    U: None,
    VIS: ('Month chips Nov·Dec·Jan; v4 shows Oct·Nov·Dec (QA-DEF-507, still reproduces).', 'Follow v4 or record the delta.', 'Low', 'Small'),
    CON: ('"A record of money received outside the app. Coach Plus takes no payment." matches v4.', '', 'Low', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('"Signed in · Opening your workspace" toast still covers the header after the workspace is open (QA-DEF-1102 reproduces).', 'Auto-dismiss the toast when the workspace opens.', 'Low', 'Small')})
S['Fee plan and payment details'] = ('coach-w3-money-SC-021', SS + 'coach-w3-money-SC-021--fee-duplicate-day.png', {
    U: ('After saving a new fee version the page still shows only "Current fee: ₹2,500"; the scheduled ₹2,700 from 7 Dec is not listed, and the duplicate-day refusal says "Not saved. Refresh and try again." (QA-DEF-1502).', 'List versions as in v4 ("Version 2: ₹2,700 monthly · From 7 Dec") and say "A fee already starts on this day".', 'Medium', 'Small'),
    VIS: ('v4 V.plan lists each version with start date and due day; the app has no list.', 'Add the version list.', 'Medium', 'Small'),
    CON: ('A fee of 99999999999 is refused with "Enter a fee above zero with up to 2 decimals", which does not say there is a maximum.', 'Say "Enter a fee up to ₹<max>".', 'Low', 'Small'),
    A11Y: ('Fields show their label only as placeholder text, which disappears once typing starts (accessible names are present).', 'Add visible labels above the fields.', 'Medium', 'Small'),
    PERF: ('Save payment details confirmed in 0.8 s.', '', 'Low', 'Small'),
    TRUST: ('"Families pay you directly by UPI. We never hold the money." is clear; only UPI id and display name are asked.', '', 'Low', 'Small')})
S['Monthly invoices'] = ('coach-w3-money-SC-020', SS + 'coach-w3-money-SC-028--monthly-invoices.png', {
    U: ('The month picker opened on January although December had no live invoice; easy to bill the wrong month.', 'Default to the current month and state the month in the button ("Create 1 invoice for December").', 'Medium', 'Small'),
    VIS: None,
    CON: ('QUESTION: a January invoice created today uses ₹2,500 although a ₹2,700 version starts 7 Dec; the rule "later fee changes never alter an invoice" is clear, but which fee applies to a future month is not shown.', 'Show the fee that will be used per month in the preview line.', 'Medium', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('Confirmation step "Amounts are fixed once created. No payment request is sent." is good.', '', 'Low', 'Small')})
S['Invoice (receipts, UPI, credit, corrections)'] = ('coach-w3-money-SC-028', SS + 'coach-w3-money-SC-012--reverse-done.png', {
    U: ('Messages from an earlier action stay on screen (after a refused dispute the credit-note result still shows "A reason is required"); one long page mixes receipts, UPI, credit and corrections.', 'Clear old messages on each new action; group actions under headings or tabs.', 'Medium', 'Medium'),
    VIS: ('v4 UPI header is "Pay by UPI · <child>" with "₹ due" below; app shows "Pay by UPI · ₹2,400 due".', 'Follow v4.', 'Low', 'Small'),
    CON: ('Receipt times are raw UTC ISO strings with microseconds ("2026-12-06T03:16:15.525094+00:00") and "Ledger reference <uuid>" is shown (QA-DEF-1503).', 'Show "6 Dec, 8:46 am" in IST; hide the ledger id or shorten it.', 'High', 'Small'),
    A11Y: None,
    PERF: ('Manual payment confirmed and the balance refreshed within about 3 s; offline save refused cleanly.', '', 'Low', 'Small'),
    TRUST: ('Receipt preview names the child and offers Share/WhatsApp; fee items to one family are on the R-G2 allowed list but naming a child outside the app is parked as DEBT-18.', 'Keep under DEBT-18 review before launch.', 'Medium', 'Small')})
S['Reconciliation'] = ('coach-w3-money-SC-024', SS + 'coach-w3-money-SC-024--reconciliation-dec.png', {
    U: ('Only the current month (2026-12) is shown and there is no month switch, so January receipts recorded today cannot be reconciled.', 'Add the same month chips as Fees.', 'Medium', 'Small'),
    VIS: None, CON: None, A11Y: None, PERF: None, TRUST: None})
S['Parent app (money and workshop receive path)'] = ('coach-w3-money-SC-029', SS + 'coach-w3-money-SC-029--parent-home.png', {
    U: ('The connected parent has no place to see an invoice, the UPI link or tap "I have paid" (QA-DEF-1504).', 'Mount the parent UpiPayCard under the child.', 'High', 'Medium'),
    VIS: ('"Today\'s class" card is repeated twice for the same batch (two classes today).', 'Show one card per batch with both times.', 'Low', 'Small'),
    CON: ('"Class times below are shown in UTC" in a family app set to Asia/Kolkata.', 'Show times in the family time zone.', 'Medium', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('Coach is told "1 family told in the app" after cancelling a workshop but the parent sees nothing (QA-DEF-1512).', 'Show workshop notices in the parent inbox, or stop claiming the family was told.', 'High', 'Medium')})
S['Workshops and camps'] = ('coach-w5-tutor-extras-SC-005', SS + 'coach-w5-tutor-extras-SC-005--camp-enrolled-fee-and-kit-lines.png', {
    U: ('Enrol list is empty after a reload until Today has loaded (QA-DEF-1506); an enrolled child still shows an "Enrol" button.', 'Load students on this screen; show "Enrolled" instead of Enrol.', 'High', 'Small'),
    VIS: ('No page heading (the card title is not a header) and dates show as 2026-12-20 instead of the v4 style "Sun 20 Dec".', 'Add a page header and friendly dates.', 'Low', 'Small'),
    CON: ('Raw database errors reach the coach ("violates check constraint workshops_fee_paise_check", "date/time field value out of range") (QA-DEF-1505).', 'Validate dates, fee cap and title length in the form with plain messages.', 'High', 'Small'),
    A11Y: ('No heading on the page, so screen-reader users cannot jump to it.', 'Mark "Workshops and camps" as a header.', 'Medium', 'Small'),
    PERF: None,
    TRUST: ('"No refund is sent automatically; review each payment yourself." is honest and clear.', '', 'Low', 'Small')})
S['My Class Page'] = ('coach-w4-business-SC-022', SS + 'coach-w4-business-SC-022--classpage-phone.png', {
    U: ('Before a provider profile exists every Save draft fails with "Your page was not saved ... try again" although the page says you can preview now (QA-DEF-1508).', 'Say "Save your profile first" with a link to Profile.', 'High', 'Small'),
    VIS: ('Matches v4 V.classpage structure (about, preview, share needs a checked profile).', '', 'Low', 'Small'),
    CON: ('QUESTION: "Guaranteed results: your child will become a champion artist in a month." saves on the class page; the promise guard applies to paths and cards only.', 'Decide whether the promise guard should also cover the public class page.', 'Medium', 'Small'),
    A11Y: ('About field stops at 600 characters with no counter.', 'Show "123 of 600".', 'Low', 'Small'),
    PERF: None,
    TRUST: ('Phone, email, street address and child names are refused with clear reasons.', '', 'Low', 'Small')})
S['Profile and verification'] = ('coach-w4-business-Q7-002', SS + 'coach-w4-business-SC-021--profile-saved.png', {
    U: ('Save profile shows no confirmation message after a valid save.', 'Show "Profile saved."', 'Medium', 'Small'),
    VIS: None,
    CON: ('Years 200 is refused with "Enter years of experience as a whole number" (wrong reason).', 'Say the allowed range.', 'Low', 'Small'),
    A11Y: None,
    PERF: ('This page took 16 s to open once at 1280x800 (other opens 2.9 s).', 'Watch provider_profiles load time.', 'Low', 'Small'),
    TRUST: ('"Only you and a reviewer can see them" for documents is clear.', '', 'Low', 'Small')})
S['Listing'] = ('coach-w4-business-SC-021', EX + 'Q15-EXP-listing--390.png', {
    U: ('Unverified coaches see only "Get verified first" with no preview of what the listing will look like (v4 shows a preview).', 'Let the coach fill and preview the listing before verification.', 'Low', 'Medium'),
    VIS: ('v4 V.listing has age range, venue, capacity, price, trial terms and cancellation policy fields; app shows none until verified.', 'Record as delta or build.', 'Medium', 'Medium'),
    CON: None, A11Y: None, PERF: None, TRUST: None})
S['Trials (menu page and batch trial requests)'] = ('coach-w4-business-SC-001', SS + 'coach-w4-business-SC-001--trial-accepted-hold.png', {
    U: ('"Propose a time" with an empty time does nothing and says nothing; guardian phone "12" is accepted (QA-DEF-1509).', 'Show "Enter a day and time" and validate a 10-digit phone.', 'Medium', 'Small'),
    VIS: ('v4 V.trials has status chips (Requested, Proposed, Accepted ...); the app keeps trials inside each batch and the menu page only points there.', 'Record as delta.', 'Low', 'Medium'),
    CON: ('"Seat held for 47h 59m" and "nobody is enrolled automatically" are clear.', '', 'Low', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('A trial with the same name as an enrolled child is saved without any warning at request time (warning only at enrol).', 'Warn when the name matches an enrolled child.', 'Low', 'Small')})
S['Batch detail (venue, rental, teaching path)'] = ('coach-w4-business-SC-015', SS + 'coach-w4-business-SC-015--rental-end-d44.png', {
    U: ('Very long page: make-ups, announcements, venue, reschedules, teaching path, trials and students on one scroll.', 'Collapse sections or add an in-page index.', 'Medium', 'Medium'),
    VIS: None,
    CON: ('"1 connected guardians" (plural with 1).', 'Use "1 connected guardian".', 'Low', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('Teaching path "is kept in this browser only; closing this browser tab clears it" on the web: a coach can lose work.', 'Save drafts on the server.', 'High', 'Medium')})
S['Staff and roles'] = ('coach-w4-business-SC-011', SS + 'coach-w4-business-SC-011--staff-person-added-coach.png', {
    U: ('A person added as Coach for a batch opens an empty workspace and is offered owner actions (QA-DEF-1507).', 'Scope the Coach role to assigned batches and hide owner actions.', 'High', 'Large'),
    VIS: ('v4 V.staff lists staff with role and batches plus "Recent actions"; the app has no recent-actions log.', 'Add the activity list or record the delta.', 'Low', 'Medium'),
    CON: ('"<script>@x.test" passes the email format check (then refused for batches).', 'Use stricter email validation.', 'Low', 'Small'),
    A11Y: ('Role selector "Role Admin"/"Coach" fails axe aria-required-attr (critical) at 1280x800 (QA-DEF-1510).', 'Use radio semantics with aria-checked.', 'Medium', 'Small'),
    PERF: None,
    TRUST: ('Role explanations ("never sees fees", "Access ends on the date shown") are clear; invite link warns it works once for 7 days.', '', 'Low', 'Small')})
S['Staff workspace (Coach role)'] = ('coach-w4-business-SC-012', SS + 'coach-w4-business-SC-012--staff-coach-students.png', {
    U: ('Coach-role Today offers "Start with one class / Create my class" and "Set up your first teaching batch" in someone else\'s academy.', 'Hide setup actions for staff.', 'High', 'Small'),
    VIS: None,
    CON: ('Families error says "Check your connection" when the real cause is permission (403).', 'Say "You do not have access to Families".', 'Medium', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('Server refuses owner writes (create_workshop 403): fail-closed holds.', '', 'Low', 'Small')})
S['My Week'] = ('coach-w4-business-SC-017', EX + 'Q15-EXP-my-week--390.png', {
    U: ('No "Add your own slot" form (v4 V.myweek has date/start/end/place) and no link to Venues or "I cannot teach today".', 'Add the slot form and links.', 'Medium', 'Medium'),
    VIS: ('Two headings "My Week" and "My week" on the same page.', 'Keep one heading.', 'Low', 'Small'),
    CON: ('Travel warning "Only 15 minutes to reach the next place." is clear.', '', 'Low', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('v4 says "Only you see this. From other academies it shows time and place only"; the app has no such reassurance line.', 'Add the line.', 'Low', 'Small')})
S['Waitlist and seats'] = ('coach-w4-business-SC-009', EX + 'Q15-EXP-waitlist-and-seats--390.png', {
    U: ('"Not built yet" page (QA-DEF-1516); the database rules for fair seat offers exist but cannot be used.', 'Build V.waitlist or hide the row.', 'Medium', 'Large'),
    VIS: ('v4 V.waitlist not built.', '', 'Medium', 'Large'),
    CON: ('Honest "Nothing here is saved or sent" wording.', '', 'Low', 'Small'),
    A11Y: None, PERF: None, TRUST: None})
S['Reports'] = ('coach-w4-business-Q7-013', SS + 'coach-v8-reports-X-001--reports-previous-month.png', {
    U: ('Only an attendance report with month arrows; no enrolment, collection or communication report and no export (QA-DEF-1511).', 'Add the v4 chips and Preview export.', 'Medium', 'Medium'),
    VIS: ('v4 V.reports has four report chips and an export preview.', '', 'Medium', 'Medium'),
    CON: ('Definitions of "Classes held", "Attendance rate" and "Excused" are clear.', '', 'Low', 'Small'),
    A11Y: None, PERF: None, TRUST: None})
S['Child card (student profile)'] = ('coach-w5-tutor-extras-SC-003', SS + 'coach-w5-tutor-extras-SC-003--monthly-card-on-profile.png', {
    U: ('Child cards are only reachable inside each student profile; the menu "Child cards" row opens the Students list (QA-DEF-902).', 'Build V.cards (list of this month\'s cards).', 'Medium', 'Medium'),
    VIS: None,
    CON: ('Thin-month wording matches S-27 ("This says nothing about how the child is doing").', '', 'Low', 'Small'),
    A11Y: None, PERF: None,
    TRUST: ('"Child reports are shared inside the app only, never by WhatsApp" is clear.', '', 'Low', 'Small')})
S['Teaching path'] = ('coach-w5-tutor-extras-SC-001', SS + 'coach-w5-tutor-extras-SC-001--teaching-path-approve.png', {
    U: ('Four questions then a draft works well; the promise guard explains what to change.', '', 'Low', 'Small'),
    VIS: ('Path is inside the batch page; v4 V.paths lists all batches with status.', 'Build V.paths.', 'Medium', 'Medium'),
    CON: None, A11Y: None, PERF: None,
    TRUST: ('Draft stored in the browser only on web (see Batch detail).', 'Server-side drafts.', 'High', 'Medium')})

def main():
    out = []
    for screen, (tid, evd, cats) in S.items():
        for c in CATS:
            v = cats.get(c)
            if v is None:
                out.append([tid, screen, c, NI, '', '', '', evd, BY])
            else:
                out.append([tid, screen, c, v[0], v[1], v[2], v[3], evd, BY])
    with open(os.path.join(ROOT, RUN, 'REMARKS.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(['test_id', 'screen', 'remark_category', 'remark', 'suggestion', 'impact', 'effort', 'remark_evidence', 'remark_by']); w.writerows(out)
    # one remark per scenario row: the screen's highest-impact remark for that row's key screen
    order = {'High': 0, 'Medium': 1, 'Low': 2}
    per = {}
    for screen, (tid, evd, cats) in S.items():
        best = sorted([(order[v[2]], c, v) for c, v in cats.items() if v and v[1]], key=lambda x: x[0])
        if best and tid not in per:
            _, c, v = best[0]; per[tid] = [tid, c, v[0], v[1], v[2], v[3], evd]
    extra = {
        'coach-w3-money-SC-029': None, 'coach-w5-tutor-extras-SC-005': None,
        'coach-w4-business-Q7-008': ['coach-w4-business-Q7-008', A11Y, 'Role selector fails axe aria-required-attr (critical).', 'Use radio semantics with aria-checked.', 'Medium', 'Small', SS + 'Q15-A11Y-staff-and-roles--1280.png'],
        'coach-w5-tutor-extras-Q7-008': ['coach-w5-tutor-extras-Q7-008', U, 'Empty enrol list after reload with no explanation.', 'Load students on the Workshops screen or say "Open Today first".', 'High', 'Small', SS + 'coach-w5-tutor-extras-Q7-015--camp-after-reload.png'],
        'coach-w3-money-Q7-004': ['coach-w3-money-Q7-004', CON, 'Offline save says "The balance may have changed. Refresh and try again." although the cause is no connection (the offline banner is correct).', 'Say "You are offline. Nothing was saved."', 'Low', 'Small', SS + 'coach-w3-money-Q7-004--offline-credit-note.png'],
        'coach-w1-families-Q7-001': ['coach-w1-families-Q7-001', U, 'Disabled invite button gives no reason.', 'Show the missing step under the button.', 'Medium', 'Small', SS + 'coach-w1-families-Q7-001--invite-unchecked-confirmation.png'],
        'coach-w4-business-Q7-001': ['coach-w4-business-Q7-001', U, 'Empty "Propose a time" tap is silent; phone "12" accepted.', 'Validate and explain.', 'Medium', 'Small', SS + 'coach-w4-business-Q7-001--trial-badPhone.png'],
        'coach-w5-tutor-extras-Q7-001': ['coach-w5-tutor-extras-Q7-001', CON, 'Raw database constraint text shown to coaches.', 'Plain-language validation in the form.', 'High', 'Small', SS + 'coach-w5-tutor-extras-Q7-001--camp-hugeFee.png'],
        'coach-w4-business-Q7-002': ['coach-w4-business-Q7-002', A11Y, 'Silent 600-character stop on About, no counter.', 'Show a character counter.', 'Low', 'Small', SS + 'coach-w4-business-SC-022--classpage-after-profile-aboutLong.png'],
    }
    for k, v in extra.items():
        if v: per[k] = v
    per['coach-w3-money-SC-029'] = ['coach-w3-money-SC-029'] + [U, S['Parent app (money and workshop receive path)'][2][U][0], S['Parent app (money and workshop receive path)'][2][U][1], 'High', 'Medium', SS + 'coach-w3-money-SC-029--parent-home.png']
    per['coach-w5-tutor-extras-SC-005'] = ['coach-w5-tutor-extras-SC-005', TRUST, S['Parent app (money and workshop receive path)'][2][TRUST][0], S['Parent app (money and workshop receive path)'][2][TRUST][1], 'High', 'Medium', SS + 'coach-w5-tutor-extras-SC-005--camp-cancelled-families-told.png']
    with open(os.path.join(ROOT, RUN, 'row_remarks.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(['test_id', 'remark_category', 'remark', 'suggestion', 'impact', 'effort', 'remark_evidence']); w.writerows(per.values())
    print(len(out), 'remark rows;', len(S), 'screens;', len(per), 'row remarks')

if __name__ == '__main__':
    main()
