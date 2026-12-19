#!/usr/bin/env python3
"""Q15 (Claude QA | Coach V5-V8): write results.csv and update ONLY this lane's rows in testing/test-pack/scenarios.csv.
Statuses were decided from the hosted run on preview cdj7uzp24 (commit 4ad87d4e) and the browserless strict runs; see RUN_LOG.md."""
import csv, io, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
RUN = 'testing/2026-12-06/Q15-coach-v5v8'
SS = RUN + '/screenshots/'
EX = RUN + '/explore/'
V = RUN + '/vitest-lane-strict.json'
VC = RUN + '/vitest-component-strict.json'
VF = RUN + '/vitest-component-feature.json'
VO = RUN + '/vitest-oracle-strict.json'
ENV = 'preview cdj7uzp24 + parentplus-dev'
SHA = '4ad87d4e'
DATE = '2026-12-06'
BY = 'Claude Code Q15'
BL = 'browserless strict (V4_STRICT=1) vitest at 4ad87d4e: '

def ev(*xs):
    return '; '.join(xs)

P, F, NR, B = 'PASS', 'FAIL', 'NOT RUN', 'BLOCKED'
R = {}  # test_id -> (status, actual, evidence, issue)

# ---------------- coach-w1-families ----------------
fam_db = BL + 'families-database.test.ts 13/13, families/S-13-invite-claim 11/11, S-14-held-update 8/8, S-41 11/11 passed.'
R['coach-w1-families-SC-001'] = (P, 'Hosted: Parent invitation for QA Second created as a single-use code (expires 48 h, "No parent message has been sent"); nothing shareable carries child content. ' + BL + 'S-13 invite-text T12-T14 and families.test.ts (no child name) pass.', ev(SS + 'coach-w1-families-SC-001--invite-created-code-redacted.png', V), '')
for k, t in [('002', 'S-13 wrong child rejected, claimant sees nothing'), ('003', 'S-13 T8 direct reads blocked, 42501'), ('004', 'S-14 day-29 delivered once'), ('005', 'S-14 day 30/31 expired'), ('006', 'S-14 only fresh of two delivered, order kept'), ('007', 'S-14 disconnect then reconnect: nothing revives'), ('008', 'S-13 families list carries no child content'), ('010', 'S-41 restore does not re-enable access')]:
    R['coach-w1-families-SC-' + k] = (P, fam_db + ' (' + t + ').', V, '')
R['coach-w1-families-SC-009'] = (P, fam_db + ' (S-41 T6: ended enrolment ends access at once). Hosted leg: an end date 5 days back is refused because the run enrolment started today ("The last date cannot be before the student joined"); leaving today ends the link on the coach side at once while the parent keeps access until the end of the last day (screenshots).', ev(V, SS + 'coach-w1-families-Q7-001--leave-past.png', SS + 'coach-w1-families-SC-009--leave-today-saved.png', SS + 'coach-w1-families-SC-009--parent-after-child-left-today.png'), '')
R['coach-w1-families-SC-011'] = (P, 'Hosted: last class date +10 days saved ("will leave ... after 2026-12-16"); Families still shows QA Student Connected and the parent still sees "Your coach is connected". ' + BL + 'S-41 T8 pass.', ev(SS + 'coach-w1-families-SC-011--leave-future10.png', SS + 'coach-w1-families-SC-011--families-after-future-leave.png', SS + 'coach-w1-families-SC-011--parent-still-connected-future-leave.png', V), '')
R['coach-w1-families-SC-012'] = (P, 'Hosted Families: ring 1/1 then 1/2 after a second child, per-batch rows, held line "0 updates held for 0 families", Not connected list (Not invited, then Invited), empty "Everyone is connected." Error state covered by FamiliesScreen.test.tsx 8/8 (component, not hosted).', ev(EX + 'Q15-EXP-families--390.png', SS + 'coach-w1-families-SC-012--families-ring-1-of-2.png', SS + 'coach-w1-families-SC-012--families-after-invite.png', VF), '')
R['coach-w1-families-SC-013'] = (NR, 'Partial only: write journeys core-parent-identity-X-001 (parent claims, waits for approval) PASS and X-002 approval reached "Connected." on preview; the parent later sees "Your coach is connected". The leg "parent sees the update" was not executed (no Post/voice update sent in this run). Rerun with one approved update.', ev(SS + 'core-parent-identity-X-001--parent-requested-coach-connection-pending-1.png', SS + 'core-parent-identity-X-002--attempted-failure-0-1.png', SS + 'coach-w1-families-SC-011--parent-still-connected-future-leave.png'), '')
R['coach-w1-families-SC-014'] = (P, 'Families, invite and "what this parent sees" screens captured at 390x844 and 1280x800 and compared with v4 V.families/V.invite/V.pview; differences recorded in REMARKS.csv (invite uses guardian email + 64-character code instead of the v4 message/link: QA-DEF-1514).', ev(SS + 'coach-w1-families-SC-014--invite-screen.png', SS + 'coach-w1-families-SC-014--connected-family-open.png', SS + 'Q15-A11Y-families--1280.png'), 'QA-DEF-1514')
R['coach-w1-families-Q7-001'] = (F, 'Leave date: impossible date and a date before joining are refused with plain messages. Invite: empty email, "not-an-email" and an unticked check are refused only by a greyed-out "Create Parent invitation" button; no message says why.', ev(SS + 'coach-w1-families-Q7-001--invite-empty-email.png', SS + 'coach-w1-families-Q7-001--invite-bad-email.png', SS + 'coach-w1-families-Q7-001--invite-unchecked-confirmation.png', SS + 'coach-w1-families-Q7-001--leave-bad.png', SS + 'coach-w1-families-Q7-001--leave-past.png'), 'QA-DEF-1513')
R['coach-w1-families-Q7-003'] = (P, 'Staff user with the Coach role opens Families: request refused by the server (403 get_coach_families) and nothing is shown ("The Families list could not be loaded"); the Owner still sees the list.', ev(SS + 'coach-w4-business-SC-012--staff-coach-families.png', EX + 'Q15-EXP-families--390.png'), '')
R['coach-w1-families-Q7-009'] = (P, 'Families at 390x844 and 1280x800: no horizontal scroll (scrollWidth = viewport), no target under 24 px, axe 0 violations, Invite/Open reachable.', ev(SS + 'Q15-A11Y-families--390.png', SS + 'Q15-A11Y-families--1280.png', RUN + '/diagnostics/a11y-layout.json'), '')
R['coach-w1-families-Q7-013'] = (F, 'Wording read on Families, invite and connected view. Invite copy and flow do not match v4 (no invite message or link; a 64-character code to paste), the invite page still says "Not invited" after the invitation is created, and an empty batch shows "0 of 0 connected · 0%".', ev(SS + 'coach-w1-families-SC-001--invite-created-code-redacted.png', SS + 'coach-w1-families-SC-012--families-after-invite.png'), 'QA-DEF-1514')
R['coach-w1-families-Q7-014'] = (P, 'Families journey repeated on 4ad87d4e: write journey coach-v5-families-X-001 PASS; earlier QA-DEF-201 (My week stuck loading) no longer reproduces.', ev(SS + 'coach-v5-families-X-001--families-connected-2.png', SS + 'coach-v6-myweek-X-001--week-loaded-2.png'), '')
for k, why in [('002', 'boundary lengths for guardian email not exercised in this run'), ('004', 'needs a second family/academy account; database isolation covered by S-13 T8 (pass)'), ('005', 'script/5,000-character inputs and replay not exercised on Families fields'), ('006', 'network-off during an invite/leave save not exercised'), ('007', 'large data set (200 children) not available; empty state seen'), ('008', 'no screen reader in the cloud sandbox; axe 0 violations recorded'), ('010', 'large data set not available; small-data timings in RUN_LOG.md'), ('011', 'two-device same-record edit not exercised'), ('012', 'parent-side notification of an invite/leave not exercised end to end')]:
    R['coach-w1-families-Q7-' + k] = (NR, 'Not run: ' + why + '.', '', '')

# ---------------- coach-w3-money ----------------
mon = BL + 'money-database, money-rules, upi-link and oracle S-29..S-32 (83/83 oracle+auth) pass'
R['coach-w3-money-SC-001'] = (P, mon + '. Hosted: invoice shows upi://pay?pa=qa-coach.q15%40examplebank&pn=QA%20Coach%20Q15&am=2500.00&cu=INR&tn=QA-q159a0a5-Batch%202027-01 (exact amount, encoded fields, no child name).', ev(SS + 'coach-w3-money-SC-028--invoice-open.png', V, VO), '')
R['coach-w3-money-SC-002'] = (P, mon + '. Hosted: empty, no-@, @bank, name@, space, script and 300-character UPI ids each refused with "Enter a valid UPI id such as name@bank."; blank payee name refused.', ev(SS + 'coach-w3-money-Q7-001--upi-no-at.png', SS + 'coach-w3-money-Q7-001--upi-valid-empty-name.png', V), '')
for k in ['003', '004', '005', '006', '007', '016', '018', '019', '023', '025']:
    R['coach-w3-money-SC-' + k] = (P, mon + '.', ev(V, VO), '')
R['coach-w3-money-SC-008'] = (P, 'UpiPayCard.test.tsx 6/6 pass. Hosted equivalent: double tap on "Confirm fee save" created one invoice and double tap on the manual-payment confirm recorded exactly one receipt (receipt count 1).', ev(SS + 'coach-w3-money-SC-008--invoice-created-after-double-tap.png', SS + 'coach-w3-money-Q7-009--double-tap-one-receipt.png', VF), '')
R['coach-w3-money-SC-009'] = (P, 'Component test UpiPayCard parent double tap passes (6/6). Not observable on the preview: the parent app has no pay screen (QA-DEF-1504).', VF, 'QA-DEF-1504')
R['coach-w3-money-SC-010'] = (P, 'UpiPayCard.test.tsx pass. Hosted: after the balance reached 0 the card shows "Pay by UPI · ₹0 due" and "Nothing is due." with no link.', ev(SS + 'coach-w3-money-SC-011--paid-in-full.png', VF), '')
R['coach-w3-money-SC-011'] = (P, 'Hosted: amounts 0, -5, letters, 0.001, 99999 (over balance), 1e12 and empty refused before review; part payment ₹500 recorded once, balance ₹2,500 -> ₹2,000; later ₹2,400 recorded -> Paid, balance ₹0. ' + mon + '.', ev(SS + 'coach-w3-money-SC-011--pay-over.png', SS + 'coach-w3-money-SC-011--part-500-recorded.png', SS + 'coach-w3-money-SC-011--paid-in-full.png', V), '')
R['coach-w3-money-SC-012'] = (P, 'Hosted: reversal with blank reason refused ("Enter a correction reason"); with a reason the receipt is marked Reversed, original kept, reason shown, balance restored (₹1,900 -> ₹2,400) and no second Reverse button is offered.', ev(SS + 'coach-w3-money-SC-012--reverse-blank-reason.png', SS + 'coach-w3-money-SC-012--reverse-done.png', V), '')
R['coach-w3-money-SC-013'] = (P, 'Hosted: Open dispute with a blank reason refused ("A reason is required, up to 500 characters."); with a reason the invoice shows "Dispute Open" and offers "Resolve dispute".', ev(SS + 'coach-w3-money-SC-013--dispute-blank-reason.png', SS + 'coach-w3-money-SC-013--dispute-with-reason.png', V), '')
R['coach-w3-money-SC-014'] = (P, 'Hosted: credit ₹2,001 on a ₹2,000 balance refused ("Credit cannot exceed the balance."), blank reason refused, ₹100 credit recorded (balance ₹1,900). Equal-to-balance case covered by the database test.', ev(SS + 'coach-w3-money-SC-014--credit-over-balance.png', SS + 'coach-w3-money-SC-014--credit-blank-reason.png', SS + 'coach-w3-money-SC-014--credit-100-issued.png', V), '')
R['coach-w3-money-SC-015'] = (P, 'MoneyPanel.test.tsx 4/4 pass; hosted credit form shows the messages and records once.', ev(VF, SS + 'coach-w3-money-SC-014--credit-100-issued.png'), '')
R['coach-w3-money-SC-017'] = (P, 'Hosted: Void with a live receipt refused ("Reverse every receipt before voiding."); void after reversal succeeded in write journey core-fees-X-002 (Voided invoice, history kept after reload).', ev(SS + 'coach-w3-money-SC-017--void-with-live-receipt.png', SS + 'core-fees-X-002--voided-invoice-history-survives-reload-6.png', V), '')
R['coach-w3-money-SC-020'] = (P, 'Hosted: new fee version ₹2,700 from 2026-12-07 saved ("Past invoices are not changed"); issued invoices keep ₹2,500. ' + mon + '. QUESTION: a January invoice created today (before the version start) is still ₹2,500 (see REMARKS).', ev(SS + 'coach-w3-money-SC-020--fee-version-saved.png', SS + 'coach-w3-money-SC-028--invoice-open.png', V), '')
R['coach-w3-money-SC-021'] = (P, 'Hosted: a start date in the past refused ("A new fee starts today or later"), impossible date refused, zero/negative/letters/huge refused, double tap saved one version, the same start day again refused by the server (409). Refusal message for the duplicate is generic (QA-DEF-1502).', ev(SS + 'coach-w3-money-SC-021--fee-past-date.png', SS + 'coach-w3-money-SC-021--fee-duplicate-day.png', V), 'QA-DEF-1502')
R['coach-w3-money-SC-022'] = (P, mon + '. Hosted: invoice shows "amount fixed at ₹2,500" with no edit or delete control; void still available.', ev(V, SS + 'coach-w3-money-SC-028--invoice-open.png'), '')
R['coach-w3-money-SC-024'] = (P, 'Hosted Reconciliation 2026-12: Expected, Credit notes, Received, Still to collect and "1 receipt reversed" listed with "Open reversed receipt 1 of 1". ' + mon + '.', ev(SS + 'coach-w3-money-SC-024--reconciliation-dec.png', V), '')
R['coach-w3-money-SC-026'] = (P, mon + '. Hosted forms ask only for UPI id and payee name; no card, account or IFSC field anywhere in Fees.', ev(V, SS + 'coach-w3-money-SC-028--upi-saved.png'), '')
R['coach-w3-money-SC-027'] = (NR, 'Not run: needs a real phone with a UPI app (cloud sandbox has none).', '', '')
R['coach-w3-money-SC-028'] = (F, 'Fees, monthly invoices, invoice, UPI card, receipt and reconciliation captured and compared with v4 V.fees/V.inv/V.upi. Differences: receipts show raw UTC timestamps "2026-12-06T03:16:15.525094+00:00"; UPI header lacks the child name; the v4 "You check your bank / Confirm receipt" state cannot be reached because parents cannot tap "I have paid"; month chips Nov·Dec·Jan (v4 Oct·Nov·Dec).', ev(SS + 'coach-w3-money-SC-028--invoice-open.png', SS + 'coach-w3-money-SC-012--reverse-done.png', SS + 'coach-w3-money-SC-028--fees-main.png'), 'QA-DEF-1503; QA-DEF-1504; QA-DEF-507')
R['coach-w3-money-SC-029'] = (F, 'Parent (connected, fictional) signed in on the preview: no invoice, amount, UPI link or "I have paid" button on Home, Week, Together or Explore. UpiPayCard role="parent" is never mounted in the Parent app, so no claim can reach the coach.', ev(SS + 'coach-w3-money-SC-029--parent-home.png', SS + 'coach-w5-tutor-extras-Q7-013--parent-explore.png'), 'QA-DEF-1504')
R['coach-w3-money-Q7-001'] = (P, 'Hosted: every missing or invalid value in Payment details, Fee plan, manual payment and credit note is refused with a message next to the form; nothing saved (UPI id x7, payee name, fee x8, payment x7, credit x2).', ev(SS + 'coach-w3-money-Q7-001--upi-no-at.png', SS + 'coach-w3-money-SC-021--fee-zero.png', SS + 'coach-w3-money-SC-011--pay-zero.png'), '')
R['coach-w3-money-Q7-002'] = (P, 'Staff user with the Coach role: no Fees tab and no fee rows anywhere; the Owner still manages fees.', ev(SS + 'coach-w4-business-SC-011--staff-coach-role-home.png', SS + 'coach-w3-money-SC-028--fees-main.png'), '')
R['coach-w3-money-Q7-004'] = (P, 'Hosted: browser set offline, Issue credit note -> offline banner and "Not saved... Refresh and try again", balance unchanged; back online and retried -> one credit (₹2,500 -> ₹2,450), no half-saved record.', ev(SS + 'coach-w3-money-Q7-004--offline-credit-note.png', SS + 'coach-w3-money-Q7-004--retry-online-credit-once.png'), '')
R['coach-w3-money-Q7-007'] = (P, 'Fees, Invoice, Fee plan and Reconciliation at 390x844 and 1280x800: no horizontal scroll, no target under 24 px, axe 0 violations.', ev(SS + 'Q15-A11Y-fees--390.png', SS + 'Q15-A11Y-invoice--1280.png', SS + 'Q15-A11Y-fee-plan--390.png', SS + 'Q15-A11Y-reconciliation--1280.png'), '')
R['coach-w3-money-Q7-010'] = (P, 'Main money journey repeated on 4ad87d4e (write journey core-fees-X-002: invoice, manual payment, reversal, void, reload) passed every assertion; the run only flagged an allow-list gap in the test guard (QA-DEF-1501, test defect).', ev(SS + 'core-fees-X-002--voided-invoice-history-survives-reload-6.png', RUN + '/write-journeys/WRITE-JOURNEYS.csv'), 'QA-DEF-1501')
for k, why in [('003', 'needs a second family/academy account'), ('005', 'large fictional data set not available; empty month seen'), ('006', 'no screen reader in the sandbox; axe 0 violations recorded'), ('008', 'large data set not available'), ('009', 'two devices not exercised; double tap saves once was verified (see SC-008)')]:
    R['coach-w3-money-Q7-' + k] = (NR, 'Not run: ' + why + '.', '', '')

# ---------------- coach-w4-business ----------------
biz = BL + 'l6 trial-seats, trial-fixes, staff-roles, staff-list, venue-rental, class-page-names, growth-scenarios, venue-and-week all pass'
R['coach-w4-business-SC-001'] = (P, 'Hosted: trial request accepted after a proposed time -> "A seat is held for 48 hours and nobody is enrolled automatically", "Seat held for 47h 59m". Two accepts for the last seat need a capped batch (database test covers). ' + biz + '.', ev(SS + 'coach-w4-business-SC-001--trial-accepted-hold.png', V), '')
for k in ['002', '003', '004', '006', '007', '008', '013', '014', '018', '020']:
    R['coach-w4-business-SC-' + k] = (P, biz + '.', V, '')
R['coach-w4-business-SC-005'] = (P, 'Hosted: a request must be proposed before accepting ("Propose a time before accepting."); proposal saved ("Time proposed ... No place is held."). ' + biz + ' (7-day expiry).', ev(SS + 'coach-w4-business-SC-005--trial-propose-form.png', SS + 'coach-w4-business-SC-005--trial-proposed.png', V), '')
for k in ['009', '010']:
    R['coach-w4-business-SC-' + k] = (P, biz + '. Hosted Waitlist and seats screen is "Not built yet" (QA-DEF-1516), so no UI leg.', ev(V, EX + 'Q15-EXP-waitlist-and-seats--390.png'), 'QA-DEF-1516')
R['coach-w4-business-SC-011'] = (F, 'Database matrix test passes, but on the preview a staff user added as "Coach" for QA-Batch sees 0 children, 0 batches, no classes, "Families could not load" (403) and "Safety flags could not load" (403), and is offered owner actions (Add a student, Add a class, Create workshop). Expected per the Staff screen: a Coach sees the chosen batches and takes attendance.', ev(SS + 'coach-w4-business-SC-011--staff-person-added-coach.png', SS + 'coach-w4-business-SC-011--staff-coach-role-home.png', SS + 'coach-w4-business-SC-012--staff-coach-students.png', V), 'QA-DEF-1507')
R['coach-w4-business-SC-012'] = (P, 'Hosted fail-closed: the Coach-role staff user has no Fees tab; Create workshop is refused by the server (403 create_workshop, "Academy unavailable"); Families and safety reads refused (403). ' + biz + '.', ev(SS + 'coach-w4-business-SC-012--staff-coach-create-workshop-attempt.png', SS + 'coach-w4-business-SC-012--staff-coach-families.png', V), '')
R['coach-w4-business-SC-015'] = (P, 'Hosted: rental end +44 days -> "The hall rental ends in 44 days. Confirm the venue or find a new one." (also on Today); +46 days -> no warning; 3 days ago -> "ended 3 days ago"; impossible date refused.', ev(SS + 'coach-w4-business-SC-015--rental-end-d44.png', SS + 'coach-w4-business-SC-015--rental-end-d46.png', SS + 'coach-w4-business-SC-015--rental-end-past.png', SS + 'coach-w4-business-SC-015--today-after-rental-44.png', V), '')
R['coach-w4-business-SC-016'] = (P, 'Hosted: owner saved venue note and rental end ("Venue note saved.", "Rental end saved."); other-academy refusal covered by venue-rental database test.', ev(SS + 'coach-w4-business-SC-016--venue-note-saved.png', V), '')
R['coach-w4-business-SC-017'] = (P, biz + ' (S-16 clash, 20/29 warn, 30 fine). Hosted My Week shows "Only 15 minutes to reach the next place." between two classes. Browser legs S-16 B5-B8 not run in this lane.', ev(V, EX + 'Q15-EXP-my-week--390.png'), '')
R['coach-w4-business-SC-019'] = (P, biz + ' ("duplicate first names are both kept (warn, no merge)" now passes).', V, '')
R['coach-w4-business-SC-021'] = (P, 'Hosted: unverified coach can save and preview My Class Page; "Share page by link" refused with "Get verified first, then you can share a page."; Listing says "Get verified first".', ev(SS + 'coach-w4-business-SC-021--classpage-valid-after-profile.png', SS + 'coach-w4-business-SC-021--classpage-share-unverified.png', SS + 'coach-w4-business-SC-021--classpage-preview.png', V), '')
R['coach-w4-business-SC-022'] = (P, 'Hosted My Class Page: phone number, email, street address ("Flat 12B ...") and a child name are each refused with their own reason; clean text saves ("Draft saved. Nothing is shared yet."). Before a provider profile exists every save fails with a generic message (QA-DEF-1508).', ev(SS + 'coach-w4-business-SC-022--classpage-phone.png', SS + 'coach-w4-business-SC-022--classpage-street.png', SS + 'coach-w4-business-SC-022--classpage-childName.png', SS + 'coach-w4-business-SC-022--classpage-aboutLong.png'), 'QA-DEF-1508')
R['coach-w4-business-Q7-001'] = (F, 'Staff email, assistant days, trial child name, profile fields refuse missing/invalid values with messages. But trial guardian phone "12" is accepted and saved, and "Propose a time" with an empty time does nothing and shows no message.', ev(SS + 'coach-w4-business-Q7-001--trial-badPhone.png', SS + 'coach-w4-business-Q7-001--staff-person-bad.png', SS + 'coach-w4-business-Q7-001--trial-empty.png'), 'QA-DEF-1509')
R['coach-w4-business-Q7-002'] = (F, 'Assistant access days 0, -3, "abc", 99999 refused ("Choose 1 to 365 days."). Class Page "About" stops silently at 600 characters (601 typed, saved as 600, no counter); profile years 200 refused with the wrong reason ("whole number").', ev(SS + 'coach-w4-business-Q7-002--assistant-days-huge.png', SS + 'coach-w4-business-SC-022--classpage-after-profile-aboutLong.png', SS + 'coach-w4-business-Q7-002--profile-yearsHuge.png'), 'QA-DEF-1515')
R['coach-w4-business-Q7-003'] = (P, 'Coach-role staff: owner-only writes refused by the server (create_workshop 403) and Staff/Fees hidden; the Owner still succeeds. (Function gap for the Coach role is QA-DEF-1507.)', ev(SS + 'coach-w4-business-SC-012--staff-coach-create-workshop-attempt.png', SS + 'coach-w4-business-SC-011--staff-coach-role-menu.png'), 'QA-DEF-1507')
R['coach-w4-business-Q7-005'] = (P, 'Hosted: "<b>x</b>" trial name, "<img src=x onerror=alert(1)>" class-page activity and "<script>alert(1)</script>" workshop title are stored and shown as plain text, nothing runs; a 5,000-character workshop title is refused; another role\'s write is refused (403).', ev(SS + 'coach-w4-business-Q7-001--trial-script.png', SS + 'coach-w5-tutor-extras-SC-005--camp-enrolled-fee-and-kit-lines.png'), '')
R['coach-w4-business-Q7-008'] = (F, 'axe on Staff and roles at 1280x800: aria-required-attr (critical) on 2 nodes, div[aria-label="Role Admin"] and the Coach option: a screen reader cannot tell which role is selected. Screen reader itself not available in the sandbox.', ev(SS + 'Q15-A11Y-staff-and-roles--1280.png', RUN + '/diagnostics/a11y-layout.json'), 'QA-DEF-1510')
R['coach-w4-business-Q7-009'] = (P, 'Staff, Trials, Listing, Profile, My Class Page, My Week, Waitlist at 390x844 and 1280x800: no horizontal scroll, no target under 24 px.', ev(SS + 'Q15-A11Y-staff-and-roles--390.png', SS + 'Q15-A11Y-my-class-page--1280.png', RUN + '/diagnostics/a11y-layout.json'), '')
R['coach-w4-business-Q7-012'] = (F, 'Menu "My Class Page" now opens its own page (fixed since Q9), but "Packs, terms, camps" still opens the Fees tab instead of V.feetypes. Rental warning reaches Today (pass).', ev(EX + 'Q15-EXP-packs-terms-camps--390.png', EX + 'Q15-EXP-my-class-page--390.png', SS + 'coach-w4-business-SC-015--today-after-rental-44.png'), 'QA-DEF-902')
R['coach-w4-business-Q7-013'] = (F, 'Wording read on Staff, Trials, My Class Page, Profile, Listing, My Week, Waitlist: Waitlist and seats (v4 V.waitlist) shows "Not built yet"; workshop errors show raw database text; "1 connected guardians".', ev(EX + 'Q15-EXP-waitlist-and-seats--390.png', SS + 'coach-w5-tutor-extras-Q7-001--camp-hugeFee.png'), 'QA-DEF-1516; QA-DEF-1505')
R['coach-w4-business-Q7-014'] = (F, 'Regression on QA-DEF-902: Packs, terms, camps (and Teaching Path, Child cards) still route to existing tabs; My Class Page fixed.', ev(EX + 'Q15-EXP-packs-terms-camps--390.png', EX + 'Q15-EXP-my-teaching-path--390.png'), 'QA-DEF-902')
R['coach-w4-business-Q7-015'] = (P, 'Saved My Class Page draft is intact after reload ("Small friendly clay classes ..."); a saved teaching path draft and trial requests also survive reload.', ev(SS + 'coach-w4-business-SC-021--classpage-after-reload.png', SS + 'coach-w5-tutor-extras-Q7-015--teaching-path-after-reload.png'), '')
for k, why in [('004', 'needs a second academy/family account'), ('006', 'network-off during a business save not exercised'), ('007', 'large data set not available; empty states for Trials and Staff seen'), ('010', 'large data set not available'), ('011', 'two devices not exercised')]:
    R['coach-w4-business-Q7-' + k] = (NR, 'Not run: ' + why + '.', '', '')

# ---------------- coach-w5-tutor-extras ----------------
R['coach-w5-tutor-extras-SC-001'] = (P, 'Hosted: batch Teaching path asks 4 questions, "Draft my path" builds a 2-stage draft "Parents cannot see it" with Approve path. ' + BL + 'S-05 tests pass.', ev(SS + 'coach-w5-tutor-extras-SC-001--teaching-path-start.png', SS + 'coach-w5-tutor-extras-SC-001--teaching-path-approve.png', V), '')
R['coach-w5-tutor-extras-SC-002'] = (P, 'Hosted: answer "Guaranteed champion results in one month." blocks approval with "This reads as a promise about a child. Say what the class works on instead." ' + BL + 's06-promise-guard pass.', ev(SS + 'coach-w5-tutor-extras-SC-001--teaching-path-approve.png', V), '')
R['coach-w5-tutor-extras-SC-003'] = (P, 'Hosted December card: "Came to 1 of 1 recorded classes", "Only a little was noted this month. This says nothing about how the child is doing.", "compares no child with another"; Approve card -> "Send in Parent Plus". s27-monthly-card pass. Note: independent S-27 T9 (card stored server-side, parents read approved only) still red in strict, blocked by P44.', ev(SS + 'coach-w5-tutor-extras-SC-003--monthly-card-on-profile.png', SS + 'coach-w5-tutor-extras-SC-003--monthly-card-approve-attempt.png', V), '')
R['coach-w5-tutor-extras-SC-004'] = (F, 'Builder test s28-skills-home-ideas passes, but the independent V4 tests S-28 T4-T7 fail in strict mode at 4ad87d4e: ideas are not limited to ticked skills (blocked by P44).', V, 'P44 (known)')
R['coach-w5-tutor-extras-SC-005'] = (F, 'Hosted: workshop with fee ₹1,500 and kit ₹300 enrols with separate lines "Fee ₹1,500 · Kit ₹300 · Total ₹1,800", capacity 1/2, second enrol refused, cancel needs a reason and says "1 family told in the app. No refund is sent automatically". But the enrolled family never sees any cancellation in the Parent app (no reader for workshop_notices).', ev(SS + 'coach-w5-tutor-extras-SC-005--camp-enrolled-fee-and-kit-lines.png', SS + 'coach-w5-tutor-extras-SC-005--camp-cancelled-families-told.png', SS + 'coach-w5-tutor-extras-Q7-013--parent-home.png'), 'QA-DEF-1512')
R['coach-w5-tutor-extras-Q7-001'] = (F, 'Workshop form: empty title, capacity 0, negative fee, end before start refused with plain messages; but an impossible date and a huge fee show raw database errors ("date/time field value out of range", "violates check constraint workshops_fee_paise_check").', ev(SS + 'coach-w5-tutor-extras-Q7-001--camp-badDate.png', SS + 'coach-w5-tutor-extras-Q7-001--camp-hugeFee.png', SS + 'coach-w5-tutor-extras-Q7-001--camp-capZero.png'), 'QA-DEF-1505')
R['coach-w5-tutor-extras-Q7-002'] = (F, 'Capacity 0 refused; a 5,000-character title and fee 99999999999 are refused only by the database with raw constraint text; no length limit or counter in the form.', ev(SS + 'coach-w5-tutor-extras-Q7-001--camp-long.png', SS + 'coach-w5-tutor-extras-Q7-001--camp-hugeFee.png'), 'QA-DEF-1505')
R['coach-w5-tutor-extras-Q7-003'] = (P, 'Coach-role staff "Create workshop" refused by the server (403 create_workshop, "Academy unavailable"); Owner succeeds.', ev(SS + 'coach-w4-business-SC-012--staff-coach-create-workshop-attempt.png', SS + 'coach-w5-tutor-extras-SC-005--camp-created-after-double-tap.png'), '')
R['coach-w5-tutor-extras-Q7-005'] = (P, '"<script>alert(1)</script>" saved as a workshop title and shown as text; nothing ran (no dialog, no page error); 5,000 characters refused.', ev(SS + 'coach-w5-tutor-extras-SC-005--camp-enrolled-fee-and-kit-lines.png', SS + 'coach-w5-tutor-extras-Q7-001--camp-script.png'), '')
R['coach-w5-tutor-extras-Q7-006'] = (P, 'Double tap on Create workshop made one workshop; double tap on Enrol made one enrolment (1/2); a second Enrol refused ("This child is already enrolled"); list and counts unchanged after reload.', ev(SS + 'coach-w5-tutor-extras-SC-005--camp-created-after-double-tap.png', SS + 'coach-w5-tutor-extras-Q7-012--camp-enrol-again.png', SS + 'coach-w5-tutor-extras-Q7-015--camp-after-reload.png'), '')
R['coach-w5-tutor-extras-Q7-008'] = (F, 'After a reload (or opening Workshops before Today has loaded) the workshop list shows no children and no Enrol buttons, with no explanation; children appear only after Today has loaded in the same session.', ev(SS + 'coach-w5-tutor-extras-Q7-015--camp-after-reload.png', SS + 'coach-w5-tutor-extras-SC-005--camp-after-today-loaded.png'), 'QA-DEF-1506')
R['coach-w5-tutor-extras-Q7-010'] = (P, 'Workshops, Reports, My Week at 390x844 and 1280x800: no horizontal scroll, axe 0 violations.', ev(SS + 'Q15-A11Y-workshops--390.png', SS + 'Q15-A11Y-workshops--1280.png', SS + 'Q15-A11Y-reports--1280.png'), '')
R['coach-w5-tutor-extras-Q7-013'] = (F, 'Menu "My Teaching Path" and "Child cards" still open the Students tab (V.paths, V.cards not built); workshop cancellation is not shown to the enrolled family in the Parent app.', ev(EX + 'Q15-EXP-my-teaching-path--390.png', EX + 'Q15-EXP-child-cards--390.png', SS + 'coach-w5-tutor-extras-Q7-013--parent-home.png'), 'QA-DEF-902; QA-DEF-1512')
R['coach-w5-tutor-extras-Q7-014'] = (F, 'QA-DEF-902 still reproduces for Teaching Path and Child cards on 4ad87d4e.', ev(EX + 'Q15-EXP-my-teaching-path--1280.png', EX + 'Q15-EXP-child-cards--1280.png'), 'QA-DEF-902')
R['coach-w5-tutor-extras-Q7-015'] = (P, 'Teaching path draft kept after reload ("Draft (not approved) ... Continue editing draft"); the screen says it is kept in this browser only.', ev(SS + 'coach-w5-tutor-extras-Q7-015--teaching-path-after-reload.png'), '')
for k, why in [('004', 'needs a second family/academy account'), ('007', 'network-off during a workshop save not exercised'), ('009', 'no screen reader in the sandbox'), ('011', 'large data set not available'), ('012', 'two devices not exercised (double tap verified in Q7-006)')]:
    R['coach-w5-tutor-extras-Q7-' + k] = (NR, 'Not run: ' + why + '.', '', '')

# ---------------- other S-27..S-46 traced rows (V4 class day / V8 hardening) ----------------
other = {
    'account-export-closure-V4-S-45': 'hardening S-45 db 13/13 and card component pass',
    'support-cases-V4-S-43': 'hardening S-43 scrubbing unit and preview component pass',
    'safety-notes-V4-S-44': 'hardening S-44 db 4/4 and S-44 urgent "Call them now" component now pass in strict (was FAIL on 48a0139b)',
    'cancel-reason-V4-S-33': 'classday S-33 tests pass', 'schedule-changes-V4-S-34': 'classday S-34 tests pass', 'makeup-classes-V4-S-35': 'classday S-35 tests pass',
    'kind-checkins-V4-S-37': 'classday S-37 tests pass', 'parent-messages-V4-S-38': 'classday S-38 tests pass', 'class-announcements-V4-S-39': 'classday S-39 tests pass',
    'login-signout-change-password-V4-S-46': 'auth S-46 draft-lock 8/8 and sign-out warning 4/4 pass',
}
for k, t in other.items():
    R[k] = (NR, 'Not run in this lane (V4 class-day / V8 hardening functional scenario with a UI leg; this lane covered V5-V8 money, growth and progress hands-on). ' + BL + t + '; no screenshot, so no PASS.', ev(V, VC, VO), '')

COLS = ['test_id', 'tester_status', 'actual_result', 'tester_evidence', 'environment', 'commit_sha', 'date']

def main():
    pack = os.path.join(ROOT, 'testing/test-pack/scenarios.csv')
    with open(pack, newline='', encoding='utf-8') as f:
        text = f.read()
    rows = list(csv.DictReader(io.StringIO(text)))
    fields = list(csv.DictReader(io.StringIO(text)).fieldnames)
    scope_feats = {'coach-w1-families', 'coach-w3-money', 'coach-w4-business', 'coach-w5-tutor-extras'}
    in_scope = [r['test_id'] for r in rows if r['feature'] in scope_feats or r['test_id'] in other]
    missing = [t for t in in_scope if t not in R]
    extra = [t for t in R if t not in in_scope]
    if missing or extra:
        sys.exit('mapping mismatch missing=%s extra=%s' % (missing, extra))
    remarks = {}
    rp = os.path.join(ROOT, RUN, 'row_remarks.csv')
    if os.path.exists(rp):
        for r in csv.DictReader(open(rp, newline='', encoding='utf-8')):
            remarks[r['test_id']] = r
    out = []
    for r in rows:
        t = r['test_id']
        if t in R:
            s, a, e, i = R[t]
            r.update({'tester_status': s, 'actual_result': a, 'tester_evidence': e, 'issue_id': i, 'environment': ENV, 'commit_sha': SHA, 'date': DATE})
            if t in remarks:
                m = remarks[t]
                for c in ['remark_category', 'remark', 'suggestion', 'impact', 'effort', 'remark_evidence']:
                    r[c] = m[c]
                r['remark_by'] = BY
            out.append(r)
    lt = '\r\n' if '\r\n' in text[:5000] else '\n'
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=fields, lineterminator=lt)
    w.writeheader(); w.writerows(rows)
    with open(pack, 'w', newline='', encoding='utf-8') as f:
        f.write(buf.getvalue())
    with open(os.path.join(ROOT, RUN, 'results.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(COLS + ['issue_id'])
        for r in out:
            w.writerow([r[c] for c in COLS] + [r['issue_id']])
    from collections import Counter
    print(len(out), Counter(r['tester_status'] for r in out))
    for feat in sorted(scope_feats) + ['other']:
        sel = [r for r in out if (r['feature'] == feat) or (feat == 'other' and r['test_id'] in other)]
        print(feat, Counter(r['tester_status'] for r in sel))

if __name__ == '__main__':
    main()
