# Builds results.csv and updates the RB1 rows of testing/test-pack/scenarios.csv (only those rows; others byte-identical).
import csv, io, os, shutil, glob
ROOT = '/home/claude/qa-q35'; F = 'testing/2026-12-06/Q18-R2-B1'; SS = F + '/screenshots/'
SHA = 'df501d016bc8cc68154e77939e5735f4c1d037e6'; DATE = '2026-12-06'
ENV_H = 'Hosted preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n + parentplus-dev, Chrome 390x844 (1280x800 for desktop shots)'
ENV_F = 'Local fixture e2e (Expo web, fixture transport) at product code of ' + SHA[:8] + ', Chrome'
ENV_V = 'Local vitest at product code of ' + SHA[:8]
ids = [x['test_id'] for x in csv.DictReader(open(ROOT + '/testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv')) if x['r2_lane'] == 'RB1']
# fixture screenshots: copy e2e-out/<dir>/test-finished-1.png -> screenshots/<test_id>--fixture.png
EO = '/tmp/claude-0/s/934626150196/scratchpad/e2e-out/'
def fx(tid, key):
    d = [p for p in glob.glob(EO + '*') if key in p]
    if not d: raise SystemExit('no fixture dir for ' + key)
    dst = SS + tid + '--fixture.png'; shutil.copy(d[0] + '/test-finished-1.png', ROOT + '/' + dst); return dst
def S(name): 
    p = SS + name + '.png'; assert os.path.exists(ROOT + '/' + p), p; return p
VU = F + '/vitest/unit.json'; VC = F + '/vitest/component.json'; EL = F + '/e2e/list.txt'
NR_BUDGET = 'NOT RUN: round 2 budget'
R = {}
def put(tid, st, act, ev, issue='', env=None):
    R[tid] = dict(tester_status=st, actual_result=act, tester_evidence=ev, issue_id=issue, environment=env or ENV_H)
def nr(tid, why): put(tid, 'NOT RUN', why, '', '', '')

# ---------- core-fees ----------
p = 'core-fees-'
put(p+'X-003', 'NOT APPLICABLE', 'Billing month has no free-text field: Create monthly invoices offers chips Dec / Jan / Feb only, so an invalid month cannot be entered.', S('Q40-create-monthly'))
put(p+'X-004', 'PASS', 'Boundary months offered as chips and accepted: 2026-12 and 2027-01 (21 invoices created for 2027-01, DB 21 rows, 21 distinct). 2026-13/2026-00 cannot be entered (chips only).', S('Q40-create-monthly')+'; '+S('Q40-fees-Jan'))
nr(p+'X-005', 'NOT RUN: ORACLE-MISSING: TEST_DATA valid month 2026-11 was current when written; Create monthly invoices now offers Dec/Jan/Feb only, past month not offered.')
put(p+'X-006', 'FAIL', 'Invoice due date is fixed ("Due on the 10th"); the date inputs present were tested. Fee plan "Starts on": 2026-13-01, 29-11-2026, blank refused with "Enter the start date as YYYY-MM-DD."; 1999-12-31 refused "A new fee starts today or later". But impossible date 2027-02-29 and 2101-01-01 give the generic "Not saved. Refresh and try again." (set_fee_plan 400) instead of a field message. Received date: invalid values refused but always with "The date cannot be empty or in the future." (wrong for 1999-12-31 / 2026-13-01).', S(p+'X-006--date-invalid'), 'QA-DEF-3503; QA-DEF-3504')
put(p+'X-007', 'FAIL', 'Upper boundary 2101-01-01 on fee plan Starts on refused only with the generic "Not saved. Refresh and try again."; lower boundary 1999-12-31 refused with a plain rule message. 2000-01-01 / 2100-12-31 accepted cases not applicable (start must be today or later).', S(p+'X-006--date-invalid'), 'QA-DEF-3503')
put(p+'X-008', 'NOT APPLICABLE', 'No due-date input in the build: every invoice is due on the 10th of its month (Create monthly invoices note).', S('Q40-create-monthly'))
put(p+'X-009', 'PASS', 'Fee plan amount -1, 12.345, 1,500, ₹500, abc, blank and 1000000000.00 each refused with "Enter a fee above zero with up to 2 decimals."; typed value kept; nothing saved (Current fee unchanged). Payment amount 0, -100, 10.999, blank, 1;DELETE, abc refused "Enter an amount above zero with up to 2 decimals.". Batch fee invalid values refused.', S(p+'X-009--amount-neg')+'; '+S(p+'X-009--payment-zero')+'; '+S('core-roster-X-007--fee-neg'))
put(p+'X-010', 'PASS', 'Batch fee 0 accepted ("₹0/month"), 999999999 accepted ("₹99,99,99,999/month"), 1000000000.00 refused (field caps at 12 chars, value 1000000000.0 refused with a message). Remark: 1999.50 shows as "₹1,999.5/month".', S('core-roster-X-008--fee-over')+'; '+S('core-roster-X-038--batches-many'))
put(p+'X-011', 'PASS', 'Valid amounts 2500, 1999.50 and 1500 accepted as batch fees and shown after reload of the batch list; invoices carry ₹1,500.', S('core-roster-X-009--fee-decimal')+'; '+S('Q40-fees-Jan'))
put(p+'X-014', 'PASS', 'Payment amount over balance (1500.01 on balance 1,500) refused: "That is more than the balance..."; 0 refused; 500 (part) accepted once. Untested: 0.01 and exactly-balance (covered by fixture e2e fees.spec "invoice and manual payments persist, show partial/paid balances").', S(p+'X-014--over-balance')+'; '+fx(p+'X-014','fees-invoice-and-manua'), 'QA-DEF-3505')
put(p+'X-020', 'PASS', 'Hosted: invoices, a ₹500 manual payment, its reversal and the void are shown from the server after navigation; DB read: 21 invoices (21 distinct enrolment+month), 1 payment, 1 reversal, 1 voided invoice. Second device not used; reload/restart persistence covered by fixture e2e fees.spec.', S('core-fees-X-043--voided')+'; '+fx(p+'X-020','fees-invoice-and-manua'))
put(p+'X-021', 'PASS', 'DB read (parentplus-dev, own academy 3f6da649): fee_invoices 21 issued + 2 SQL-seeded, all academy_id = own academy, 21 distinct (enrolment, month); fee_payments 1; reversal 1 kept with reason; voided invoice kept with void_reason (history kept). Issued invoices are immutable (trigger refused UPDATE).', S('core-fees-X-043--voided'))
nr(p+'X-023', 'NOT RUN: round 2 budget (two-tab conflicting fee changes not executed)')
put(p+'X-024', 'PASS', 'Fixture e2e (same commit) "device storage failure sends no payment; retry and changed-balance rejection retain the editable form" and "lost payment response survives restart and exact retry creates only one payment" passed. Hosted: a double-confirmed monthly create showed "Resolve pending fee save ... Retry this exact request" and the store held exactly 21 invoices.', S('core-fees-X-042--create-double')+'; '+fx(p+'X-024','fees-device-storage'), '', ENV_F+'; '+ENV_H)
put(p+'X-025', 'PASS', 'Hosted pending-save recovery after double confirm resolved to "21 invoices created" with 21 rows in DB (no duplicate); fixture "lost payment response ... exact retry creates only one payment" passed.', S(p+'X-025--retry-pending')+'; '+fx(p+'X-025','fees-lost-payment'), '', ENV_F+'; '+ENV_H)
nr(p+'X-026', 'NOT RUN: round 2 budget (session expiry during fees not executed)')
put(p+'X-027', 'PASS', 'All Supabase REST reads aborted: Fees shows "Fees need attention · Fees could not be loaded. Check your connection and retry. Reference: PP-ZL9VI4-6"; no fake "No invoices here." and no ₹0 headline.', S(p+'X-027--load-fail-20s'))
put(p+'X-028', 'PASS', 'Empty: "No invoices here."; one month with 21 invoices "21 invoices · ₹31,500"; Overdue filter with 2 rows; singular/plural correct. Loading state not captured separately.', S(p+'X-028--empty')+'; '+S('Q40-fees-Jan'))
nr(p+'X-029', 'NOT RUN: round 2 budget (23:59/00:01 IST and other device time zone not simulated)')
nr(p+'X-030', 'NOT RUN: round 2 budget (P2)')
put(p+'X-038', 'PASS', 'Fees load failure shows Reference PP-ZL9VI4-6; console/network log (logs/net-console.json) holds only URLs and status codes, no tokens, passwords, names or contacts.', S(p+'X-027--load-fail-20s'))
put(p+'X-039', 'PASS', 'Neighbours re-run at this commit: vitest fees, fees-database, fee-plans, fee-receipts, fee-reminders, overdue-fees, needs-you (251/251 pass) and fixture e2e fees, fees-v3*, fee-receipts, fee-reminders, needs-you-fees, locked coach-needs-you-fees-overdue (73/73 pass).', VU+'; '+EL+'; '+fx(p+'X-039','fees-validation-and-na'), '', ENV_V+'; '+ENV_F)
nr(p+'X-040', 'NOT RUN: round 2 budget (no pre-release records available to the lane accounts)')
put(p+'X-041', 'PASS', 'Hosted statuses seen: Due (Jan invoices), Overdue (Nov), overdue partly paid (Kiara after ₹500: Overdue, Balance ₹1,000), Voided (Voided filter). Paid and not-overdue partly paid covered by fixture FV3-03 (passed).', S(p+'X-041--voided-filter')+'; '+S('core-fees-X-042--after-double')+'; '+fx(p+'X-041','fees-v3-FV3-03-each'), '', ENV_H+'; '+ENV_F)
put(p+'X-042', 'PASS', 'Record payment confirmed with a double click: one receipt (₹500) on screen and exactly 1 fee_payments row in DB; balance ₹1,000.', S(p+'X-042--after-double'))
put(p+'X-043', 'PASS', 'Void with a live receipt refused "Reverse every receipt before voiding."; reversal needed a reason ("A reason is required."), kept the original ₹500 row marked Reversed with reason and time, balance back to ₹1,500; void with reason then succeeded, balance ₹0, history kept. Void time shown as raw UTC ISO (QA-DEF-3506).', S(p+'X-043--void-live-refused')+'; '+S(p+'X-043--reversed')+'; '+S(p+'X-043--voided'), 'QA-DEF-3506')
put(p+'X-045', 'PASS', 'Fixture e2e "preserved manual and gateway test receipts are labelled TEST and excluded from real outstanding" and locked AC-14 passed.', fx(p+'X-045','fees-preserved-manual'), '', ENV_F)

# ---------- core-roster ----------
p = 'core-roster-'
put(p+'X-003', 'PASS', 'Batch name blank and 5 spaces refused "Enter a batch name, up to 100 characters."; typed fee kept; batch count unchanged (1). "<script>alert(1)</script>" stored and shown as plain text.', S(p+'X-003--batch-name-empty')+'; '+S(p+'X-038--batches-many'))
put(p+'X-004', 'FAIL', 'Batch name of 101 characters is silently cut to 100 by the field (maxLength 100) and saved with no message; TEST_DATA expects a refusal with a message. 100 characters accepted.', S(p+'X-038--batches-many'), 'QA-DEF-3502')
put(p+'X-005', 'PASS', '"  आरव शर्मा  " saved and shown trimmed and exact; "<script>" shown as text.', S(p+'X-005--hindi-max'))
put(p+'X-007', 'PASS', 'Monthly fee -1, 12.345, 1,500, ₹500 refused "Enter a monthly fee in rupees, with up to two decimal places."; typed value kept; no batch created.', S(p+'X-007--fee-neg'))
put(p+'X-008', 'PASS', '0 and 999999999 accepted; 1000000000.00 refused with a message (count unchanged).', S(p+'X-008--fee-over'))
put(p+'X-009', 'PASS', '2500 (via plan), 1999.50 and 0 accepted and shown in the batch list.', S(p+'X-009--fee-decimal'))
put(p+'X-012', 'FAIL', 'Student name: "a" and 100 chars accepted; blank and spaces refused "Enter a student name, up to 100 characters."; 101 chars silently cut to 100 and saved (DB name length 100), no message.', S(p+'X-012--name-101')+'; '+S(p+'X-012--name-spaces'), 'QA-DEF-3502')
put(p+'X-016', 'FAIL', 'Age -1, 4.5, five, 121 refused "Enter a whole-number age between 0 and 120, or leave it blank."; 0 and 120 accepted. Age "1000" is cut by the field (maxLength 3) to "100" and saved as 100 with no message (DB age_years 100).', S(p+'X-016--age-neg')+'; '+S(p+'X-016--age-121')+'; '+S(p+'X-016--age-1000-typed'), 'QA-DEF-3501')
put(p+'X-017', 'PASS', 'Blank, 0 and 120 accepted and stored (DB 0 and 120).', S(p+'X-016--age-121'))
put(p+'X-019', 'PASS', 'Guardian email coach01, coach01@, "coach 01@example.test", @example.test refused "Check the guardian email address."; form kept, nothing saved. Blank email allowed because the form marks guardian contact optional (TEST_DATA blank-email REJECT conflicts with that copy; recorded, not filed).', S(p+'X-019--email-invalid'))
put(p+'X-020', 'PASS', 'a@b.co accepted (DB contact a@b.co).', S(p+'X-021--email-trim'))
put(p+'X-021', 'PASS', '"  coach02@example.test  " accepted and stored trimmed (DB coach02@example.test).', S(p+'X-021--email-trim'))
nr(p+'X-023', 'NOT RUN: round 2 budget. Invalid phones (+1000000, +91abcde, 16 digits, 31 chars) were saved as text, which TEST_DATA allows; the WhatsApp-link refusal leg was not executed.')
nr(p+'X-024', 'NOT RUN: round 2 budget (phone boundaries saved as text; WhatsApp-link leg not executed)')
put(p+'X-025', 'PASS', '+910000000001 saved; the fee reminder opened api.whatsapp.com/send?phone=910000000001 with the reminder text.', S(p+'X-025--phone-ok')+'; '+S('fee-reminders-X-002-V2--preview'))
put(p+'X-030', 'PASS', 'Edit of Ria (guardian Asha Test, phone, second batch) shown after save and after leaving and reopening; DB rows match (students, student_contacts, enrolments). Second device not used.', S(p+'X-030--edit-saved'))
put(p+'X-031', 'PASS', 'DB read: students, student_contacts and enrolments rows carry the lane academy id only; archived student kept with archived_at (restored later); no duplicate student rows after double-tap retry.', S('restore-archived-X-006--restored'))
nr(p+'X-033', 'NOT RUN: round 2 budget (two-device conflict not executed)')
put(p+'X-034', 'PASS', 'Offline Save student: "The save could not be confirmed. Your entries are still here. Retry safely. Reference: PP-ZL9VI4-4", name kept; back online, Save (double tap) saved exactly one "Q40 Offline Kid" (4 children).', S(p+'X-034--offline-save')+'; '+S(p+'X-034--retry-saved'))
put(p+'X-035', 'PASS', 'Fixture e2e roster.spec "failed and lost-response saves preserve input and reuse the same student identity" passed.', fx(p+'X-035','roster-failed-and-lost'), '', ENV_F)
nr(p+'X-036', 'NOT RUN: round 2 budget (session expiry not executed)')
put(p+'X-037', 'PASS', 'Roster reads aborted: "Your roster could not be loaded. Check the connection and retry. Reference: PP-ZL9VI4-8"; no fake empty roster.', S(p+'X-037--load-fail-20s'))
put(p+'X-038', 'PASS', 'Empty "No students yet. Add your first student."; one batch "1 batch"; many "21 children · 1 batch"; 1280x800 layout checked.', S(p+'X-038--empty')+'; '+S(p+'X-038--list-many')+'; '+S(p+'X-038--desktop-1280'))
put(p+'X-046', 'PASS', 'Failures show a reference (PP-ZL9VI4-4/-8); console/network log holds URLs and codes only.', S(p+'X-034--offline-save'))
put(p+'X-047', 'PASS', 'vitest roster, roster-lifecycle, roster-leave-label, roster-scan-*, workspace-roster-transactions, families-* and component RosterStudents/Families/EnrolmentPause passed; fixture e2e roster, roster-lifecycle, roster-scan, fees passed (73/73).', VU+'; '+VC+'; '+EL+'; '+fx(p+'X-047','roster-batch-and-stude'), '', ENV_V+'; '+ENV_F)
nr(p+'X-048', 'NOT RUN: round 2 budget (no pre-release records available)')
put(p+'X-049', 'PASS', '"Q40 Clay" and "  q40 CLAY  " both refused "A batch with this name already exists..."; count stayed 1.', S(p+'X-049--dup-exact'))
put(p+'X-051', 'PASS', 'Archived batch Q40 Arch listed "Archived · read only"; its Edit button is disabled (aria-disabled=true).', S(p+'X-051--archived-edit-disabled'))
nr(p+'X-052', 'NOT RUN: round 2 budget (50/51 batch enrolments not built)')
nr(p+'X-053', 'NOT RUN: round 2 budget. Archive/restore done on a student without attendance, notes or invoices, so the history leg was not exercised.')

# ---------- core-roster-scan ----------
p = 'core-roster-scan-'
put(p+'X-001', 'PASS', 'Scan screen opens (batch chooser, photo button, Type names instead, limits text); no page error.', S(p+'X-001--open'))
put(p+'X-002', 'PASS', 'Fictional typed register photo scanned: 4 rows recognised, student 2 deselected, 3 saved (DB 3 new rows, Kabir not created). Names were cut to first word (see X-037).', S(p+'X-002--review')+'; '+S(p+'X-019--after-import'), 'QA-DEF-3509')
put(p+'X-003', 'PASS', 'GIF and a text file named .jpg refused "Choose a JPEG, PNG or WebP photo."; 5 MB + 1 byte refused "Choose a photo up to 5 MB."; nothing saved. Remark: 0-byte file gets "Choose a photo up to 5 MB." (misleading).', S(p+'X-003--photo-gif')+'; '+S(p+'X-003--fake-jpg')+'; '+S(p+'X-003--big-png')+'; '+S(p+'X-003--empty-jpg'))
put(p+'X-004', 'PASS', '5 MB + 1 byte refused, 0-byte refused; exactly-5 MB not tested.', S(p+'X-003--big-png'))
put(p+'X-005', 'PASS', 'PNG accepted and scanned (blank PNG: "No readable students found. Try a clearer register photo."; register PNG: 4 rows). JPEG/WebP not tested.', S(p+'X-003--blank-png')+'; '+S(p+'X-002--review'))
nr(p+'X-006', 'NOT RUN: round 2 budget (name edits inside the scan review not exercised; same rules seen in Add a student)')
nr(p+'X-007', 'NOT RUN: round 2 budget')
put(p+'X-008', 'FAIL', 'Valid names on the register "Meera Test", "Kabir Test", "आरव शर्मा", "Ria Test" were recognised as "Meera", "Kabir", "आरव", "Ria" and saved that way (DB).', S(p+'X-002--review')+'; '+S(p+'X-017--list'), 'QA-DEF-3509')
nr(p+'X-010', 'NOT RUN: round 2 budget (age edits in scan review not exercised; ages were left blank by the scan)')
nr(p+'X-011', 'NOT RUN: round 2 budget')
nr(p+'X-012', 'NOT RUN: round 2 budget')
put(p+'X-017', 'PASS', 'Imported students appear in Students (7 children) and in DB once.', S(p+'X-017--list'))
nr(p+'X-018', 'NOT RUN: round 2 budget (scan quota rows not inspected)')
put(p+'X-019', 'PASS', 'Confirm student import double-clicked: "3 students saved", 3 rows created once.', S(p+'X-019--after-import'))
nr(p+'X-020', 'NOT RUN: round 2 budget (two-device conflict not executed)')
put(p+'X-021', 'PASS', 'Fixture e2e roster-scan "an unknown save locks review and retries the exact import without duplicate profiles or another scan" passed.', fx(p+'X-021','roster-scan-an-unknown'), '', ENV_F)
put(p+'X-022', 'PASS', 'Fixture e2e "an unknown save ... retries the exact import" and "confirmed import with failed roster refresh retries only the refresh" passed.', fx(p+'X-022','roster-scan-confirmed'), '', ENV_F)
nr(p+'X-023', 'NOT RUN: round 2 budget (session expiry not executed)')
put(p+'X-024', 'PASS', 'Fixture e2e "cancelled photo selection and a failed scan retain the created batch and permit manual student entry" passed.', fx(p+'X-024','roster-scan-cancelled'), '', ENV_F)
put(p+'X-025', 'PASS', 'No readable names: plain "No readable students found..."; 4 recognised: "Review 4 recognised students", "3 selected · Q40 Pots".', S(p+'X-003--blank-png')+'; '+S(p+'X-040--existing-match'))
nr(p+'X-033', 'NOT RUN: round 2 budget')
put(p+'X-034', 'PASS', 'vitest roster-scan-model/handler/database and fixture e2e roster-scan (7 tests) and roster passed at this commit.', VU+'; '+EL+'; '+fx(p+'X-034','roster-scan-fresh'), '', ENV_V+'; '+ENV_F)
nr(p+'X-035', 'NOT RUN: round 2 budget')
nr(p+'X-036', 'NOT RUN: round 2 budget (50/51-name photo not built)')
put(p+'X-037', 'FAIL', 'Header row ("Name Age") and numbering dropped correctly, but every name lost its second word (Meera Test -> Meera, आरव शर्मा -> आरव); ages not read.', S(p+'X-002--review')+'; '+S(p+'X-019--after-import'), 'QA-DEF-3509')
put(p+'X-038', 'PASS', 'Fixture e2e "monthly scan quota refusal leaves manual entry available and saves no students" passed; hosted screen states the limits and offers Type names instead.', fx(p+'X-038','roster-scan-monthly')+'; '+S(p+'X-001--open'), '', ENV_F+'; '+ENV_H)
put(p+'X-040', 'BLOCKED', 'BLOCKED by QA-DEF-3509: the register name "Ria Test" was read as "Ria", so no existing-name match was offered and a second student "Ria" was created.', S(p+'X-040--existing-match')+'; '+S(p+'X-017--list'), 'QA-DEF-3509')

# ---------- fee-receipts ----------
p = 'fee-receipts-'
put(p+'SC-001', 'PASS', 'Before payment "Receipts · None recorded."; after ₹500 the receipt row has "View receipt". Fixture FR-01/02/08 passed.', S('core-fees-X-042--after-double')+'; '+fx(p+'SC-001','fee-receipts-FR-01'), '', ENV_H+'; '+ENV_F)
put(p+'SC-003', 'PASS', 'Receipt text on screen: academy, Receipt no RCPT-A5144130, Student, Batch, Fee month 2026-11, Amount ₹500, Date, Method CASH.', S('fee-receipts-X-002--receipt'))
put(p+'SC-009', 'PASS', 'Hide receipt removes the receipt text; "View receipt" returns.', S(p+'SC-009--hidden'))
put(p+'SC-010', 'PASS', 'Share in headless Chrome: "Sharing is not available here. Copy the receipt text above or take a screenshot."; receipt stays visible.', S(p+'SC-010--share'))
put(p+'SC-011', 'PASS', 'Fixture FR-10 "receipt can be sent on WhatsApp to the parent on file" passed.', fx(p+'SC-011','fee-receipts-FR-10-rec'), '', ENV_F)
put(p+'SC-012', 'PASS', 'No phone: "No parent phone number on file. Use Share, or add a number in Students."; Share offered.', S(p+'X-002--receipt'))
put(p+'X-002', 'PASS', 'Receipt matches the payment (₹500, 2026-12-06, Cash, Kiara Test, 2026-11).', S(p+'X-002--receipt'))
put(p+'X-006', 'PASS', 'Receipt values match DB fee_payments (1 row, ₹500); reload persistence covered by fixture FR-01/02/08. Second device not used.', S(p+'X-002--receipt')+'; '+fx(p+'X-006','fee-receipts-FR-01'), '', ENV_H+'; '+ENV_F)
put(p+'X-007', 'PASS', 'DB: 1 fee_payments row for the lane academy, 1 reversal row linked to it; the reversed payment is kept.', S('core-fees-X-043--reversed'))
put(p+'X-008', 'PASS', 'Fees reads failing show "Fees could not be loaded ... Reference"; no empty receipt list presented as data.', S('core-fees-X-027--load-fail-20s'))
put(p+'X-009', 'PASS', 'None: "None recorded."; one: receipt row with View receipt / Reverse.', S('core-fees-X-042--after-double'))
nr(p+'X-011', 'NOT RUN: round 2 budget ("Preview receipt to this family" cancel/confirm not exercised)')
nr(p+'X-012', 'NOT RUN: round 2 budget (23:59/00:01 not simulated; receipt time shown in IST "Sun 6 Dec, 21:12", QA-DEF-2003 fixed for receipts)')
nr(p+'X-013', NR_BUDGET+' (P2)')
nr(p+'X-021', 'NOT RUN: round 2 budget')
put(p+'X-022', 'PASS', 'vitest fee-receipts, fees-receipt-time, fees-v4-receipt-copy and fixture e2e fee-receipts/fees passed.', VU+'; '+EL+'; '+fx(p+'X-022','fee-receipts-FR-10-wit'), '', ENV_V+'; '+ENV_F)
nr(p+'X-023', 'NOT RUN: round 2 budget')
nr(p+'X-025', NR_BUDGET+' (P2)')

# ---------- fee-reminders ----------
p = 'fee-reminders-'
for t in ['SC-001-V2', 'SC-002-V2', 'SC-003-V2']:
    put(p+t, 'FAIL', 'The build picks the wording by days overdue (vitest tests/fee-reminders.test.ts FRM-01..03 assert levels 1/2/3 and pass); there is no "Gentle" / "Just the facts" tone choice. Hosted: one tap opens WhatsApp with the level-3 text. Neither text threatens.', VU+'; '+S('fee-reminders-X-002-V2--preview'), 'QA-DEF-3508', ENV_V+'; '+ENV_H)
put(p+'SC-004-V2', 'FAIL', 'No reminder for paid/voided (pass) but also none for a not-yet-due invoice with a balance (vitest FRM-04 and fixture e2e FRM-04 assert absence); V2 expects a reminder for any invoice with a balance.', VU+'; '+fx(p+'SC-004-V2','fee-reminders-FRM-04'), 'QA-DEF-3508', ENV_V+'; '+ENV_F)
put(p+'SC-005', 'PASS', 'Fixture e2e FRM-04 "an invoice that is not yet due has no reminder button" passed.', fx(p+'SC-005','fee-reminders-FRM-04'), '', ENV_F)
put(p+'SC-005-V2', 'FAIL', 'Not-yet-due invoice shows no reminder button (fixture FRM-04); V2 expects one for any balance.', fx(p+'SC-005-V2','fee-reminders-FRM-04'), 'QA-DEF-3508', ENV_F)
put(p+'SC-006', 'PASS', 'Hosted: Remind parent on WhatsApp opened api.whatsapp.com/send?phone=910000000001 with "Ria Test\'s 2026-11 fee of ₹1,500 has been pending since 2026-11-10..."; fixture FRM-05 passed.', S('fee-reminders-X-002-V2--preview')+'; '+fx(p+'SC-006','fee-reminders-FRM-05'), '', ENV_H+'; '+ENV_F)
put(p+'SC-007', 'PASS', 'No phone: "No parent phone number on file. Add one in Students to send a reminder."; no link, no popup.', S(p+'SC-007--no-phone'))
put(p+'X-001', 'PASS', 'Overdue invoice (Kiara 2026-11, due Tue 10 Nov) opens with Overdue chip and Remind button; no page error.', S(p+'X-001--overdue-invoice'))
put(p+'X-002', 'PASS', '26 days overdue: level-3 text "Could you please clear it, or message us if you would like to talk about it? We value having Ria Test in class." Not threatening.', S('fee-reminders-X-002-V2--preview'))
put(p+'X-002-V2', 'FAIL', 'One tap opens WhatsApp directly: no tone choice, no preview, and nothing recorded on the invoice ("Opened in WhatsApp, unknown if sent" absent).', S('fee-reminders-X-002-V2--preview'), 'QA-DEF-3508')
nr(p+'X-003', 'NOT RUN: round 2 budget (reminder with invalid stored phones not executed)')
nr(p+'X-004', 'NOT RUN: round 2 budget')
put(p+'X-005', 'PASS', '+910000000001 gives a working WhatsApp link (phone=910000000001).', S('fee-reminders-X-002-V2--preview'))
put(p+'X-010', 'PASS', 'Reminder text amount ₹1,500, month 2026-11 and due 2026-11-10 match the DB invoice d817d5ca.', S('fee-reminders-X-002-V2--preview'))
nr(p+'X-011', 'NOT RUN: round 2 budget')
nr(p+'X-012', 'NOT RUN: round 2 budget (invoice read failure on the reminder screen not injected)')
nr(p+'X-013', 'NOT RUN: round 2 budget')
put(p+'X-015', 'PASS', 'The app sends nothing itself and claims no delivery (no toast, no "sent" state) after opening WhatsApp. There is no in-app preview to cancel (see QA-DEF-3508).', S('fee-reminders-X-002-V2--preview'), 'QA-DEF-3508')
nr(p+'X-016', 'NOT RUN: round 2 budget (time-zone edges not simulated)')
nr(p+'X-017', NR_BUDGET+' (P2)')
nr(p+'X-025', 'NOT RUN: round 2 budget')
put(p+'X-026', 'PASS', 'vitest fee-reminders/fees and fixture e2e fee-reminders, fees passed.', VU+'; '+EL+'; '+fx(p+'X-026','fee-reminders-FRM-06'), '', ENV_V+'; '+ENV_F)
nr(p+'X-027', 'NOT RUN: round 2 budget')
nr(p+'X-028', NR_BUDGET+' (P2)')

# ---------- fees-v3-parity ----------
FV = {'SC-001':'fees-v3-FV3-01','SC-002':'fees-v3-FV3-02','SC-003':'fees-v3-FV3-03-each','SC-004':'fees-v3-FV3-04','SC-005':'fees-v3-FV3-05','SC-006':'fees-v3-FV3-06','SC-007':'fees-v3-FV3-03e','SC-008':'fees-v3-invoice-FV3-08','SC-009':'fees-v3-invoice-FV3-09','SC-010':'fees-v3-invoice-FV3-10-37977','SC-011':'fees-v3-invoice-FV3-10-88255','SC-012':'fees-v3-monthly-FV3-11-14258','SC-013':'fees-v3-monthly-FV3-11-21638'}
HOST = {'SC-001':'Q40-fees-Jan','SC-003':'Q40-fees-Jan','SC-004':'core-fees-X-041--voided-filter','SC-008':'fee-reminders-X-001--overdue-invoice','SC-009':'fees-v3-SC-009--reverse-no-reason','SC-012':'Q40-create-monthly'}
for k, key in FV.items():
    ev = fx('fees-v3-'+k, key) + ('; '+S(HOST[k]) if k in HOST else '')
    put('fees-v3-'+k, 'PASS', 'Fixture e2e '+key.split('-')[-1] if False else 'Fixture e2e spec for this row passed at this commit ('+key.replace('fees-v3-','')+')'+('; hosted screen matches' if k in HOST else '')+'.', ev, '', ENV_F+('; '+ENV_H if k in HOST else ''))
put('fees-v3-SC-016', 'PASS', 'Hosted: dispute without reason refused "A reason is required, up to 500 characters."; with reason saved: chip "Dispute Open" and "Resolve dispute" offered.', S('fees-v3-SC-016--dispute'))
p = 'fees-v3-parity-'
put(p+'Q7-001', 'PASS', 'Missing/invalid amounts and dates refused with plain messages next to the action; nothing saved (see core-fees-X-009).', S('core-fees-X-009--amount-neg')+'; '+S('core-fees-X-009--payment-zero'))
put(p+'Q7-002', 'PASS', 'Amount limits: 0/999999999 batch fee accepted, 1000000000.00 refused; payment over balance refused.', S('core-roster-X-008--fee-over')+'; '+S('core-fees-X-014--over-balance'))
nr(p+'Q7-003', 'NOT RUN: round 2 budget (assistant/parent/signed-out access to Fees not executed)')
put(p+'Q7-006', 'PASS', 'Reads failing: "Fees could not be loaded ... Reference"; retry offered by Refresh fees; no blank or fake list.', S('core-fees-X-027--load-fail-20s'))
put(p+'Q7-007', 'PASS', 'Empty month "No invoices here."; 21-invoice month lists and scrolls; desktop 1280 checked. 200-child set not built.', S('core-fees-X-028--empty')+'; '+S(p+'Q7-007--desktop-1280'))
put(p+'Q7-010', 'PASS', 'Double confirm of monthly invoices created 21 once; double confirm of a payment created 1.', S('core-fees-X-042--create-double')+'; '+S('core-fees-X-042--after-double'))
put(p+'Q7-011', 'FAIL', 'Today Needs you shows "2 fees overdue · ₹3,000 pending" matching the DB, but the parent app still has no fee/UPI pay screen, so families see nothing (known QA-DEF-2001).', S('needs-you-fees-overdue-X-002--today'), 'QA-DEF-2001')
put(p+'Q7-012', 'PASS', 'Main Fees journey repeated; QA-DEF-2003 fixed for receipt/reversal times (local "Sun 6 Dec, 21:12"); fixture fees specs pass. Void time still raw ISO (QA-DEF-3506).', S(p+'Q7-012--overdue-filter')+'; '+EL, 'QA-DEF-3506')

# ---------- leave-one-batch ----------
p = 'leave-one-batch-'
nr(p+'CP12.5-B', 'NOT RUN: round 2 budget (no class falls inside the 10-20 Dec pause yet)')
put(p+'CP12.5-F', 'PASS', 'Fixture e2e END-E2E-03 "a failed leave keeps the form and the other batch untouched" passed.', fx(p+'CP12.5-F','roster-lifecycle-END-E-7dcec'), '', ENV_F)
put(p+'CP12.5-H', 'FAIL', 'Pause 10-20 Dec saved (DB enrolment_pauses row) but the student profile still shows "Active · From 2026-12-06" with no pause dates and no Resume; transfer not exercised.', S('pause-resume-Q7-001--2026-12-10_2026-12-20'), 'QA-DEF-3507')
nr(p+'CP12.5-N', 'NOT RUN: round 2 budget (no full batch built)')
put(p+'SC-003', 'PASS', 'Ria leaves Q40 Fee decimal after 2026-12-31: that enrolment shows "Leaves after 2026-12-31" (DB ends_on 2026-12-31), Q40 Clay untouched (ends_on null). QA-DEF-2007 partly fixed: date now shown; still no Undo control.', S(p+'SC-003--after'), 'QA-DEF-2007')
put(p+'SC-004', 'PASS', 'Blank, "abc", 2026-02-30 refused "Enter the last class date as YYYY-MM-DD."; 2026-12-05 refused "cannot be before the student joined this batch (2026-12-06)"; date before a marked class covered by fixture END-E2E-02 (passed).', S(p+'SC-004--blank')+'; '+S(p+'SC-004--2026-12-05')+'; '+fx(p+'SC-004','roster-lifecycle-END-E-28379'), '', ENV_H+'; '+ENV_F)
put(p+'SC-005', 'PASS', 'Fixture END-E2E-03 passed (failed leave keeps form and date).', fx(p+'SC-005','roster-lifecycle-END-E-7dcec'), '', ENV_F)
nr(p+'SC-006', 'NOT RUN: round 2 budget (January invoices after a December leave not created for that batch)')
put(p+'X-001', 'PASS', 'Student profile with two batches opens (Q40 Clay, Q40 Fee decimal).', S(p+'X-001--student-detail')+'; '+S('core-roster-X-030--edit-saved'))
put(p+'X-002', 'PASS', 'Only Q40 Fee decimal got an end date; attendance kept per fixture END-E2E-01 (passed).', S(p+'SC-003--after')+'; '+fx(p+'X-002','roster-lifecycle-END-E-a69ed'), '', ENV_H+'; '+ENV_F)
put(p+'X-004', 'PASS', 'Before start refused, impossible date refused, future date accepted; same-day not tested.', S(p+'SC-004--2026-12-05'))
put(p+'X-009', 'PASS', 'After save the profile shows "Leaves after 2026-12-31" and DB ends_on 2026-12-31. Second device not used.', S(p+'SC-003--after'))
put(p+'X-010', 'PASS', 'DB enrolments: Q40 Fee decimal ends_on 2026-12-31, Q40 Clay ends_on null; no extra rows.', S(p+'SC-003--after'))
nr(p+'X-012', 'NOT RUN: round 2 budget')
put(p+'X-013', 'PASS', 'Fixture END-E2E-03 passed (failure keeps form, nothing changes).', fx(p+'X-013','roster-lifecycle-END-E-7dcec'), '', ENV_F)
nr(p+'X-014', 'NOT RUN: round 2 budget')
nr(p+'X-015', 'NOT RUN: round 2 budget')
put(p+'X-016', 'PASS', 'Roster reads failing: "Your roster could not be loaded ... Reference"; nothing presented as data.', S('core-roster-X-037--load-fail-20s'))
nr(p+'X-017', 'NOT RUN: round 2 budget')
nr(p+'X-025', 'NOT RUN: round 2 budget')
put(p+'X-026', 'PASS', 'vitest roster-lifecycle, roster-leave-label, fees, enrolment-pause and fixture e2e roster-lifecycle/fees passed.', VU+'; '+EL+'; '+fx(p+'X-026','roster-lifecycle-END-E-a69ed'), '', ENV_V+'; '+ENV_F)
nr(p+'X-027', 'NOT RUN: round 2 budget')
put(p+'X-028', 'PASS', 'Fixture e2e END-E2E-02 "a date before an already-marked class is refused with a plain reason; nothing changes" passed (no marked class built hosted).', fx(p+'X-028','roster-lifecycle-END-E-28379'), '', ENV_F)

# ---------- needs-you-fees-overdue ----------
AC = {'001':'6c09d','002':'a6e16','003':'72976','004':'25524','005':'46355','006':'e0178','007':'4b93e','008':'0cab8','009':'27482','010':'38c01','011':'6e36d','012':'4b953','013':'66c24','014':'7579e','015':'54d19','016':'5cc93','017':'398f3','018':'5cf8c'}
for n, key in AC.items():
    note = ' Hosted remark: tapping "2 fees overdue" opens Fees on "All" (Dec, "No invoices here."); the coach must tap "Overdue · all months" (as the locked spec does).' if n in ('003','004') else ''
    put('M2-41-SC-'+n, 'PASS', 'Locked acceptance e2e/acceptance/coach-needs-you-fees-overdue.spec.ts test passed at this commit (fixture transport; run only, file untouched).'+note, fx('M2-41-SC-'+n, 'coach-needs-'+key) + ('; '+S('needs-you-fees-overdue-X-002--after-tap') if note else ''), '', ENV_F)
put('M2-41-SC-041', 'PASS', 'fees*, fee-*, needs-you-fees and locked needs-you-fees-overdue specs: 73/73 passed.', EL, '', ENV_F)
nr('M2-41-SC-042', 'NOT RUN: round 2 budget (full npm run test:e2e not run; the 11 relevant spec files ran, 73/73 passed)')
put('M2-41-SC-043', 'PASS', 'npm run check at this branch: see RUN_LOG (typecheck, unit, component, check:docs, check:v4-register).', F+'/logs/npm-check.log', '', ENV_V)
put('M2-41-SC-047', 'PASS', 'Hosted Today "2 fees overdue · ₹3,000 pending" equals DB (2 issued Nov invoices of ₹1,500 due 2026-11-10, no payments); second academy "1 fee overdue · ₹1,500 pending".', S('needs-you-fees-overdue-X-002--today')+'; '+S('needs-you-fees-overdue-X-009--one-item'))
nr('M2-41-SC-048', 'NOT RUN: round 2 budget (view definition not queried)')
put('M2-41-SC-049', 'PASS', 'After an overdue invoice was added, reloading Today showed "1 fee overdue · ₹1,500 pending".', S('needs-you-fees-overdue-X-009--one-item'))
nr('M2-41-SC-051', 'NOT RUN: reviewer-process row (diff review at a commit), not a QA execution step')
p = 'needs-you-fees-overdue-'
put(p+'X-002', 'PASS', 'Today: "2 fees overdue · ₹3,000 pending" (2 students, matches DB); tapping opens Fees (All filter; overdue rows under "Overdue · all months").', S(p+'X-002--today')+'; '+S(p+'X-002--after-tap')+'; '+S('fees-v3-parity-Q7-012--overdue-filter'))
put(p+'X-006', 'PASS', 'Counts match DB in both lane academies after reload. Second device not used.', S(p+'X-002--today')+'; '+S(p+'X-009--one-item'))
nr(p+'X-007', 'NOT RUN: round 2 budget')
put(p+'X-008', 'PASS', 'All reads failing: "Needs you list could not load. Reference: PP-ZL9VI4-B"; no "All caught up".', S(p+'X-008--load-fail'))
put(p+'X-009', 'PASS', 'Empty "All caught up · New requests will show here"; one "1 fee overdue · ₹1,500 pending"; two "2 fees overdue · ₹3,000 pending".', S('Q40-onboard-after')+'; '+S(p+'X-009--one-item')+'; '+S(p+'X-002--today'))
nr(p+'X-010', 'NOT RUN: round 2 budget (23:59/00:01 not simulated; due-today rule covered by locked AC-12, passed)')
nr(p+'X-011', NR_BUDGET+' (P2)')
put(p+'X-019', 'PASS', 'Failure card carries a reference; console holds no tokens or personal data.', S(p+'X-008--load-fail'))
put(p+'X-020', 'PASS', 'vitest needs-you, needs-you-service, overdue-fees, component NeedsYou and fixture fees, needs-you-fees, locked acceptance passed.', VU+'; '+VC+'; '+EL, '', ENV_V+'; '+ENV_F)
nr(p+'X-021', 'NOT RUN: round 2 budget')

# ---------- pause-resume ----------
p = 'pause-resume-'
put(p+'Q7-001', 'PASS', 'Pause form: "abc" and 2026-02-30 refused "Enter dates as YYYY-MM-DD..."; past start refused "A pause cannot start in the past..."; end before start refused; nothing saved.', S(p+'Q7-001--abc_')+'; '+S(p+'Q7-001--2026-12-01_2026-12-20')+'; '+S(p+'Q7-001--2026-12-20_2026-12-10'))
put(p+'Q7-002', 'PASS', 'Over a year (2026-12-10 to 2028-01-10) refused "A pause can last at most a year..."; exactly one year not tested.', S(p+'Q7-001--2026-12-10_2028-01-10'))
nr(p+'Q7-003', 'NOT RUN: round 2 budget (assistant/parent roles not built; DB role refusals covered by PA-DB-11..14 vitest)')
nr(p+'Q7-006', 'NOT RUN: round 2 budget')
nr(p+'Q7-007', 'NOT RUN: round 2 budget')
put(p+'Q7-010', 'PASS', 'Confirm pause double-clicked: exactly one enrolment_pauses row (2026-12-10..2026-12-20).', S(p+'Q7-001--2026-12-10_2026-12-20'))
put(p+'Q7-011', 'FAIL', 'After a valid pause the profile shows no pause dates and no Resume; attendance on paused days cannot be checked until 10 Dec.', S(p+'Q7-001--2026-12-10_2026-12-20'), 'QA-DEF-3507')
put(p+'Q7-012', 'PASS', 'All pause messages plain and specific (examples above); no ids or jargon.', S(p+'Q7-001--form'))
put(p+'Q7-013', 'PASS', 'vitest enrolment-pause-rules/database and component EnrolmentPause passed.', VU+'; '+VC, '', ENV_V)
nr(p+'Q7-014', 'NOT RUN: round 2 budget')
for n in range(2, 24):
    put(p+'SC-%03d' % n, 'PASS', 'tests/enrolment-pause-database.test.ts (PGlite, candidate migration) PA-DB-%02d passed at this commit.' % n, VU, '', ENV_V)
put(p+'SC-025', 'PASS', 'tests/enrolment-pause-rules.test.ts PA-R-09..12 passed.', VU, '', ENV_V)
put(p+'SC-027', 'PASS', 'tests/component/EnrolmentPause.interact.test.tsx PA-C-06..08 passed.', VC, '', ENV_V)
put(p+'SC-028', 'PASS', 'tests/component/EnrolmentPause.interact.test.tsx PA-C-09..11 passed.', VC, '', ENV_V)
nr(p+'SC-030', 'NOT RUN: hosted pause saved for 10-20 Dec (DB row), but exclusion from attendance/fees cannot be observed on 6 Dec; round 2 budget')
put(p+'SC-031', 'FAIL', 'Roster/profile after a recorded pause shows no pause dates (only "Active · From 2026-12-06").', S(p+'Q7-001--2026-12-10_2026-12-20'), 'QA-DEF-3507')

# ---------- restore-archived ----------
p = 'restore-archived-'
nr(p+'SC-003-V2', 'NOT RUN: round 2 budget (batch with future classes not built hosted)')
put(p+'SC-005', 'PASS', 'Fixture RST-E2E-02 "a failed restore keeps the student archived and says so" passed.', fx(p+'SC-005','RST-E-f3865'), '', ENV_F)
put(p+'SC-006', 'PASS', 'Batch Q40 Arch (no classes) archived, "Load all saved batches" shows it "Archived · read only", Restore -> "Q40 Arch is active again." (2 active, 0 archived).', S(p+'SC-006--load-all')+'; '+S(p+'SC-006--restored'))
put(p+'SC-007', 'PASS', 'Fixture RST-E2E-04 (upcoming class blocks archive) and RST-E2E-05 (same-name restore refused) passed; hosted: a new batch with an archived batch\'s name is refused "An archived batch with this name already exists..."', fx(p+'SC-007','RST-E-aca77')+'; '+S(p+'X-025--archived-name-reuse-refused'), '', ENV_F+'; '+ENV_H)
put(p+'SC-007-V2', 'FAIL', 'Build refuses archiving a batch with upcoming classes outright (fixture RST-E2E-04 asserts the refusal); V2/v4 expects a second tap naming enrolled children and future classes, then cancels them.', fx(p+'SC-007-V2','RST-E-aca77'), 'QA-DEF-3510', ENV_F)
nr(p+'SC-008', 'NOT RUN: round 2 budget (restore of a student with a live parent link not executed)')
put(p+'X-006', 'PASS', 'Tara archived ("Student archived. Their history has been retained."), restored ("Tara Test is back in your active list..."), active list 3 children; archived list "No archived students." after.', S(p+'X-006--restored')+'; '+S(p+'X-014--archived-list'))
nr(p+'X-007', 'NOT RUN: round 2 budget')
nr(p+'X-009', 'NOT RUN: round 2 budget')
put(p+'X-010', 'PASS', 'Fixture RST-E2E-02 passed (failed restore keeps student archived, honest message).', fx(p+'X-010','RST-E-f3865'), '', ENV_F)
nr(p+'X-011', 'NOT RUN: round 2 budget')
nr(p+'X-012', 'NOT RUN: round 2 budget')
put(p+'X-013', 'PASS', 'Roster reads failing show "Your roster could not be loaded ... Reference"; no fake empty archived list.', S('core-roster-X-037--load-fail-20s'))
put(p+'X-014', 'PASS', 'Archived list with one student "Tara Test · Archived"; empty "No archived students."; batches "1 active, 1 archived".', S(p+'X-014--archived-list')+'; '+S(p+'SC-006--load-all'))
nr(p+'X-022', 'NOT RUN: round 2 budget')
put(p+'X-023', 'PASS', 'vitest roster-lifecycle and fixture roster-lifecycle (8 tests), fees passed.', VU+'; '+EL, '', ENV_V+'; '+ENV_F)
nr(p+'X-024', 'NOT RUN: round 2 budget')
put(p+'X-025', 'PASS', 'Fixture RST-E2E-05 "restoring a batch whose name is now used by an active batch is refused" passed; hosted the clash cannot arise because a new batch may not reuse an archived name.', fx(p+'X-025','RST-E-0136b')+'; '+S(p+'X-025--archived-name-reuse-refused'), '', ENV_F+'; '+ENV_H)
put(p+'X-026', 'PASS', 'Fixture RST-E2E-04 "a batch with an upcoming class cannot be archived and the reason is shown" passed.', fx(p+'X-026','RST-E-aca77'), '', ENV_F)
put(p+'X-026-V2', 'FAIL', 'Refusal instead of the V2/v4 second-tap confirm that cancels future classes.', fx(p+'X-026-V2','RST-E-aca77'), 'QA-DEF-3510', ENV_F)
nr(p+'X-027', 'NOT RUN: round 2 budget')

# ---------- coach-v3-students-parity ----------
p = 'coach-v3-students-parity-'
put(p+'Q7-001', 'PASS', 'Add a student: missing name, invalid age and invalid email each refused with a plain message next to the form; nothing saved.', S('core-roster-scan-X-006--roster-name-empty')+'; '+S('core-roster-X-016--age-neg')+'; '+S('core-roster-X-019--email-invalid'))
put(p+'Q7-002', 'FAIL', 'Limits: 100-char name, age 0/120 accepted; 121 refused; but 101-char names are silently cut to 100 and age "1000" is silently saved as 100.', S('core-roster-X-016--age-1000-typed')+'; '+S('core-roster-X-012--name-101'), 'QA-DEF-3501; QA-DEF-3502')
nr(p+'Q7-003', 'NOT RUN: round 2 budget (other roles not built)')
put(p+'Q7-006', 'PASS', 'Ria edited (guardian, phone, extra batch); DB holds one student row with the latest values. Second device not used.', S('core-roster-X-030--edit-saved'))
put(p+'Q7-007', 'PASS', 'Offline save: clear message with reference and retry; no half-saved record; retry saved once.', S('core-roster-X-034--offline-save')+'; '+S('core-roster-X-034--retry-saved'))
put(p+'Q7-008', 'PASS', 'Empty state with next step; 21 students list; 200-child set not built.', S('core-roster-X-038--empty')+'; '+S('core-roster-X-038--list-many'))
put(p+'Q7-009', 'PASS', 'Double-tap Save after offline retry created one student; double-tap batch/payment saves single.', S('core-roster-X-034--retry-saved'))
put(p+'Q7-010', 'PASS', 'New students appear in Families ("Not invited") and in Fees "Not invoiced yet" once.', S('coach-w1-families-SC-014--families-connected')+'; '+S('needs-you-fees-overdue-X-002--after-tap'))
put(p+'Q7-011', 'PASS', 'Labels and errors plain; see remarks (Proficiency levels, "record c9a282ec" id shown on profile is a remark).', S('leave-one-batch-X-001--student-detail'))
put(p+'Q7-012', 'PASS', 'Main journey repeated; fixture roster specs pass. QA-DEF-2007 partly fixed (end date shown).', S('leave-one-batch-SC-003--after')+'; '+EL, 'QA-DEF-2007')
put(p+'Q7-013', 'PASS', 'Leaving an unsaved Add-a-student form asks "Discard your unsaved changes?" with Keep editing.', S('Q40-peek'))
nr(p+'SC-019', 'NOT RUN: round 2 budget (roster, roster-lifecycle, roster-scan specs passed; feedback, coach-workflows, safety-notes specs not run)')
nr(p+'SC-020', 'NOT RUN: round 2 budget (only coach-needs-you-fees-overdue of e2e/acceptance run; 18/18 passed)')
put(p+'SC-021', 'FAIL', 'Pause can be saved (DB row) but the enrolment card does not show the pause or a Resume.', S('pause-resume-Q7-001--2026-12-10_2026-12-20'), 'QA-DEF-3507')

# ---------- coach-w1-families ----------
p = 'coach-w1-families-'
put(p+'Q7-001', 'PASS', 'Parent: wrong 64-char code refused "This invitation or request is unavailable for this account, expired, or already resolved..." (shown twice, remark); nothing created.', S(p+'Q7-001--wrong-code'))
nr(p+'Q7-002', 'NOT RUN: round 2 budget')
nr(p+'Q7-003', 'NOT RUN: round 2 budget')
nr(p+'Q7-006', 'NOT RUN: round 2 budget')
nr(p+'Q7-007', 'NOT RUN: round 2 budget (Families with 1 of 4 connected seen; large set not built)')
put(p+'Q7-011', 'PASS', 'Create Parent invitation and Approve double-clicked: one invitation code (older unused replaced), one connection (Families "1 of 4 connected").', S(p+'Q7-011--invite-created')+'; '+S(p+'SC-014--families-connected'))
put(p+'Q7-012', 'FAIL', 'Approve reaches the parent ("Your coach is connected") and Families list (1 of 4), but the family detail still says "Pending approval" and "This family is not connected" (known QA-DEF-2002 reproduces).', S(p+'SC-013--approved')+'; '+S(p+'SC-013--parent-connected'), 'QA-DEF-2002')
put(p+'Q7-013', 'PASS', 'Plain wording on invite, claim, approval; remark: wrong-code alert duplicated.', S(p+'Q7-011--invite-created')+'; '+S(p+'SC-013--requested'))
put(p+'Q7-014', 'FAIL', 'Previously filed QA-DEF-2002 (stale family detail after Approve) still reproduces.', S(p+'SC-013--approved'), 'QA-DEF-2002')
nr(p+'SC-013', 'NOT RUN: round 2 budget. Legs done hosted: coach invite, parent sign-up/child/claim (wrong code refused), coach approve, parent "Your coach is connected" all PASS; the update-visibility leg (post and see only own child) was not executed.')
nr(p+'SC-014', 'NOT RUN: round 2 budget (screenshots taken, v4 comparison not done): '+S(p+'SC-014--families-connected'))
for t in ['SC-015','SC-016','SC-017','SC-018']: nr(p+t, 'NOT RUN: round 2 budget (named families e2e spec not run)')
nr(p+'SC-020', 'NOT RUN: manual founder rows; round 2 budget')

# ---------- coach-w3-money ----------
p = 'coach-w3-money-'
put(p+'Q7-001', 'PASS', 'Missing and invalid fee values refused with plain messages; nothing saved.', S('core-fees-X-009--amount-neg'))
nr(p+'Q7-002', 'NOT RUN: round 2 budget')
put(p+'Q7-004', 'PASS', 'Fees reads failing show a clear error with reference; offline student save keeps input.', S('core-fees-X-027--load-fail-20s'))
put(p+'Q7-005', 'PASS', 'Empty Fees "No invoices here."; 21 invoices list.', S('core-fees-X-028--empty')+'; '+S('Q40-fees-Jan'))
put(p+'Q7-009', 'PASS', 'Double tap on payment and monthly create saved once.', S('core-fees-X-042--after-double'))
put(p+'Q7-010', 'PASS', 'Money journey repeated; fixture fees specs pass; QA-DEF-2003 fixed for receipt/reversal times.', S('core-fees-X-043--reversed')+'; '+EL)
nr(p+'SC-027', 'NOT RUN: needs a real phone with a UPI app (link seen: upi://pay?pa=q40test%40okfictional&am=1500.00)')

missing = [i for i in ids if i not in R]; extra = [i for i in R if i not in ids]
assert not missing and not extra, (missing, extra)
# write pack rows in place
path = ROOT + '/testing/test-pack/scenarios.csv'
raw = open(path, newline='', encoding='utf-8').read()
lines = raw.splitlines(keepends=True)
hdr = next(csv.reader([lines[0]])); idx = {h: i for i, h in enumerate(hdr)}
out = [lines[0]]; done = 0
for ln in lines[1:]:
    row = next(csv.reader([ln]))
    if row and row[0] in R:
        r = R[row[0]]
        for k in ('tester_status','actual_result','tester_evidence','issue_id','environment'): row[idx[k]] = r[k]
        row[idx['commit_sha']] = SHA; row[idx['date']] = DATE
        b = io.StringIO(); csv.writer(b, lineterminator='\r\n' if ln.endswith('\r\n') else '\n').writerow(row); out.append(b.getvalue()); done += 1
    else: out.append(ln)
open(path, 'w', newline='', encoding='utf-8').write(''.join(out))
# results.csv
rows = list(csv.DictReader(open(path, newline='', encoding='utf-8')))
with open(ROOT + '/' + F + '/results.csv', 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=hdr); w.writeheader(); [w.writerow(r) for r in rows if r['test_id'] in R]
from collections import Counter
print(done, Counter(r['tester_status'] for r in R.values()))
pc = Counter((x['priority'], R[x['test_id']]['tester_status']) for x in csv.DictReader(open(ROOT + '/testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv')) if x['r2_lane']=='RB1')
print(sorted(pc.items()))
