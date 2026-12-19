# Q20 lane B1: builds results.csv and writes lane-B1 rows into testing/test-pack/scenarios.csv in place.
import csv, json, re, os, io
ROOT = '/home/claude/qa-q20'; os.chdir(ROOT)
RUN = 'testing/2026-12-06/Q18-B'
SHA = '605aba0f8dd605a63aef99edbc566c8ca751b9f1'; DATE = '2026-12-06'
ENV = 'Preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa + parentplus-dev; headless Chrome 390x844 (and 1280x800 screens); local vitest at 605aba0f code'
S = lambda n: f'{RUN}/screenshots/{n}.png'
lane = {r['test_id'] for r in csv.DictReader(open('testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv')) if r['lane'] == 'B1'}
# vitest results: file -> passed?
res = {}
for f in ['vitest-unit.json', 'vitest-component.json']:
    for t in json.load(open(f'{RUN}/{f}'))['testResults']:
        res[t['name'].split('qa-q20/')[1]] = t['status'] == 'passed'
for f in ['vitest-v4-strict.json', 'vitest-v4-strict-component.json']:   # strict overrides for testing/v4
    for t in json.load(open(f'{RUN}/{f}'))['testResults']:
        res[t['name'].split('qa-q20/')[1]] = t['status'] == 'passed'
pat = re.compile(r'((?:tests|testing/v4|e2e|qa)/[\w./-]+?\.(?:test|spec)\.tsx?)')
BROWSER = re.compile(r'(?<!Unit \()Browser(?!less)|E2E|Acceptance|Hosted|Manual|Device|Preview|Playwright|Review', re.I)
# Hands-on overrides: (feature regex, steps regex | test_id) -> (status, actual, evidence, issue)
H = [
 ('id', 'coach-w3-money-SC-011', 'PASS', 'Hands-on: Aarav invoice Rs 1,500; part payment Rs 500 (double tap) gave one receipt, balance Rs 1,000, UPI link am=1000.00; over-balance Rs 2,000, 0, -500 and abc refused with "Enter a positive amount within the outstanding balance..." (toast). DB leg: money-database test green.', S('coach-w3-money-SC-011--part-payment-after')+'; '+S('fee-receipts-Q20--amount-invalid-2')+f'; {RUN}/fees6.json', ''),
 ('id', 'coach-w3-money-SC-012', 'PASS', 'Hands-on: reverse with blank reason refused; with reason the receipt shows Reversed with reason and time, original kept, balance back to Rs 1,500, reconciliation lists 1 reversed receipt. Second reversal leg covered by DB test (strict green).', S('coach-w3-money-SC-012--reverse-no-reason')+'; '+S('coach-w3-money-SC-012--reversed')+'; '+S('coach-w3-money-Q20--reconciliation'), 'QA-DEF-2003 (raw UTC time, cosmetic)'),
 ('id', 'coach-w3-money-SC-013', 'PASS', 'Hands-on credit note on Ria invoice: 0, -100 refused ("above zero"), 2,000 refused ("cannot exceed the balance"), blank reason refused; 200 with reason (double tap) recorded once, balance Rs 1,300.', S('coach-w3-money-SC-013--credit-invalid-2')+'; '+S('coach-w3-money-SC-013--credit-saved')+f'; {RUN}/fees7.json', 'QA-DEF-2008 (UPI amount stale until reopen)'),
 ('id', 'coach-w3-money-SC-028', 'PASS', 'Preview screenshots of invoice and UPI card: "Plain UPI link. The app never moves money and never marks anything paid on its own." matches v4; heading shows amount ("Pay by UPI · Rs 1,500 due") where v4 shows child then amount on a sub line (accepted as equivalent). Nothing-due state: "Nothing is due." shown.', S('fee-receipts-Q20--invoice-aarav')+'; '+S('fee-receipts-Q20--kiara-after-retry-check'), ''),
 ('id', 'coach-w3-money-SC-029', 'FAIL', 'Connected parent (qa-q20-r1-parent, approved for Ria Test, Ria has a Rs 1,500 due Dec invoice) sees no fee, pay or "I have paid" control on Home, Week or Explore. UpiPayCard is mounted only with role="coach" (src/fees/MoneyPanel.tsx:29).', S('coach-w3-money-SC-001--parent-home')+'; '+S('coach-w3-money-SC-001--parent-explore')+'; '+S('coach-w3-money-SC-001--parent-week'), 'QA-DEF-2001'),
 ('id', 'coach-w3-money-SC-027', 'NOT RUN', 'Needs a real phone with a UPI app; sandbox has none. Link verified textually: upi://pay?pa=qa-q20b%40okfictional&pn=QA%20Q20%20Studio&am=1500.00&cu=INR&tn=Pinch%20pots%202026-12.', S('fee-receipts-Q20--invoice-aarav'), ''),
 ('st', r'^Open Fees; confirm the screen opens', 'PASS', 'Fees tab opens with month chips, totals, filters and invoice list (empty state "No invoices here." before invoices).', S('core-fees-Q20--fees-tab')+'; '+S('Q20-EXP-tab-Fees--phone'), 'QA-DEF-507 (chips)'),
 ('st', r'^Open Today; confirm the screen opens', 'PASS', 'Today opens; Needs you card shows "3 children need feedback"; no fee item because no invoice is overdue yet (due 10 Dec).', S('Q20-EXP-tab-Today--phone'), ''),
 ('st', r'^Open a recorded payment; confirm the screen opens', 'PASS', 'Invoice with a recorded receipt opens with Receipts, View receipt, Reverse.', S('coach-w3-money-SC-011--part-payment-after'), ''),
 ('st', r'^Open archived students or all saved batches; confirm', 'PASS', 'Archived chip shows "No archived students." when empty and the archived child after archiving.', S('coach-v3-students-parity-SC-002--archived-empty')+'; '+S('restore-archived-SC-004--archived-list'), ''),
 ('st', r'^Open the roster; confirm the screen opens', 'PASS', 'Students tab opens: count line, search, batch chips, Archived chip, rows, Add/Scan/Refresh/Batches.', S('Q20-EXP-tab-Students--phone'), ''),
 ('st', r'^Open Fees; create an invoice, record a manual payment, reverse or void', 'PASS', 'Created Dec invoices (3, one per enrolment), recorded Rs 500 cash, reversed with reason, recorded Rs 1,500 UPI in full (Paid). Void not exercised.', S('core-fees-Q20--dec-created')+'; '+S('coach-w3-money-SC-012--reversed')+'; '+S('fee-receipts-Q20--kiara-after-retry-check'), ''),
 ('st', r'^Open archived students or all saved batches; restore', 'PASS', 'Archived duplicate "Ria Test" (confirm step), listed under Archived, restored (double tap = one restore_student call); message says revoked invites stay revoked.', S('restore-archived-Q20--archive-confirm')+'; '+S('restore-archived-SC-004--restored')+f'; {RUN}/ros6.json', ''),
 ('st', r'^Archive then restore a student from the archived list', 'PASS', 'Real backend (not fixture): archive then restore from the archived list works; history kept.', S('restore-archived-SC-004--archived-list')+'; '+S('restore-archived-SC-004--restored'), ''),
 ('st', r'^Open the roster; add or edit a batch or student', 'PASS', 'Added "रिया शाह Test" age 7 to Pinch pots; saved and listed (5 children).', S('core-roster-Q20--hindi-saved'), ''),
 ('st', r'^Undo a future end date', 'FAIL', 'After saving a future last class date (2026-12-31) the copy says "A future date can be undone", but the enrolment row still reads "Active · From 2026-12-06" with no end date and no Undo control.', S('leave-one-batch-Q20--saved-future'), 'QA-DEF-2007'),
 ('st', r'^Leave one batch with an end date: use each valid', 'PASS', 'Future date 2026-12-31 accepted ("Kiara Test will leave Pinch pots after 2026-12-31"); January invoices then exclude Kiara.', S('leave-one-batch-Q20--saved-future')+'; '+S('fees-v3-parity-Q20--filter-Jan'), 'QA-DEF-2007'),
 ('st', r'^Leave one batch with an end date: enter each invalid', 'PASS', 'Empty and impossible (2026-02-30) refused "Enter the last class date as YYYY-MM-DD."; before start refused "cannot be before the student joined this batch (2026-12-06)".', S('leave-one-batch-Q20--empty-date')+'; '+S('leave-one-batch-Q20--before-start')+'; '+S('leave-one-batch-Q20--impossible-date'), ''),
 ('st', r'^Roster: batches, students, guardians: use each valid "Student name"', 'PASS', 'Devanagari and spaced name kept exactly; 100 characters accepted (field caps input at 100).', S('core-roster-Q20--hindi-saved'), ''),
 ('st', r'^Roster: batches, students, guardians: enter each invalid "Student name"', 'PASS', 'Empty refused "Enter a student name, up to 100 characters."; 101st character cannot be typed (maxLength 100, silent cap).', S('core-roster-Q20--empty-name'), ''),
 ('st', r'^Roster: batches, students, guardians: enter each invalid "Age"', 'PASS', '-3 refused "Enter a whole-number age between 0 and 120, or leave it blank."', S('core-roster-Q20--long-name-negative-age'), ''),
 ('st', r'^Enter guardian phone or email without a guardian name', 'PASS', 'Refused "Enter the guardian name with their contact details."', S('core-roster-Q20--bad-guardian-email'), ''),
 ('st', r'^Invoices, payments, reversal and void: enter each invalid "Payment amount"', 'PASS', '0, -500, 2,000 (over balance) and abc refused with a message; nothing recorded (no RPC).', S('fee-receipts-Q20--amount-invalid-0')+'; '+S('fee-receipts-Q20--amount-invalid-2')+f'; {RUN}/fees5.json', ''),
 ('st', r'^Invoices, payments, reversal and void: use each valid "Payment amount"', 'PASS', '500 (part) and 1,500 (full, UPI with reference) recorded; statuses Due then Paid.', S('coach-w3-money-SC-011--part-payment-after')+'; '+S('fee-receipts-Q20--kiara-after-retry-check'), ''),
 ('st', r'^Create a second invoice for the same child, batch and month', 'PASS', 'Re-opening Create monthly invoices for Dec proposes only the new child (1 invoice), never the 3 already invoiced; double tap on confirm created 3, not 6.', S('core-fees-Q20--recreate-dec-preview')+f'; {RUN}/fees3.json', ''),
 ('st', r'^Double tap or press Enter repeatedly while trying to add or edit a bat', 'PASS', 'Double click Save student: one save_student_profile call, one row.', f'{RUN}/ros2.json; '+S('core-roster-Q20--hindi-saved'), ''),
 ('st', r'^Double tap or press Enter repeatedly while trying to create an invoice', 'PASS', 'Double click Confirm fee save: 3 create_fee_invoice calls for 3 children, no duplicates.', f'{RUN}/fees3.json; '+S('core-fees-Q20--dec-created'), ''),
 ('st', r'^Double tap or press Enter repeatedly while trying to end one batch', 'PASS', 'Double click Confirm leaving: one end_enrolment call.', f'{RUN}/ros5.json; '+S('leave-one-batch-Q20--saved-future'), ''),
 ('st', r'^Double tap or press Enter repeatedly while trying to restore', 'PASS', 'Double click Restore: one restore_student call.', f'{RUN}/ros6.json; '+S('restore-archived-SC-004--restored'), ''),
 ('st', r'^Double-tap Record payment, or record on two devices', 'PASS', 'Double click Confirm fee save on Rs 500: one record_manual_fee_payment, one receipt (two-device leg not run).', f'{RUN}/fees6.json; '+S('coach-w3-money-SC-011--part-payment-after'), ''),
 ('st', r'^Try to view a receipt for an invoice with no payment', 'PASS', 'Invoice with no payment shows "Receipts · None recorded." and no View receipt control.', S('coach-w3-money-Q20--upi-after-credit-reload'), ''),
 ('st', r'^Search field, Search button, then chips', 'PASS', 'Order on preview: search field, Search, batch chips, rows, then Add/Scan/Refresh/Batches.', S('Q20-EXP-tab-Students--phone'), ''),
 ('st', r'^Archived chip lists archived children', 'PASS', 'Archived chip: empty message, then the archived child; All batches returns.', S('coach-v3-students-parity-SC-002--archived-empty')+'; '+S('restore-archived-SC-004--archived-list'), ''),
 ('st', r'^Batch chip filters; search with no match says so', 'PASS', 'Search "Zzqx" shows "No students match these filters."; "Ria" filters to Ria Test.', S('coach-v3-students-parity-SC-003--no-match')+'; '+S('coach-v3-students-parity-SC-003--search-ria'), ''),
]
STEPS_EXTRA = {'Enrol one student in 50 batches': 'needs 50 batches (large-data set not built in this run)'}
STR = {}
for tr in csv.DictReader(open('testing/test-pack/S_TRACE.csv')):
    spec = open(tr['spec_file']).read()
    for tid in tr['pack_test_ids'].split(';'): STR[tid] = (tr['s_id'], spec)
def default(r):
    t = r['test_type']; blob = (STR.get(r['test_id'], ('', ''))[1] + ' ') + ' '.join(r[k] for k in ['preconditions', 'steps', 'prior_evidence', 'source', 'input', 'expected_result'])
    files = sorted(set(pat.findall(blob)))
    vit = [f for f in files if not (f.startswith('e2e') or f.endswith('.spec.ts'))]
    if r['source'] == 'Added 29 Nov':
        rel = ('; related automated files pass at this commit: ' + ', '.join(vit[:4])) if vit and all(res.get(f) for f in vit) else ''
        return 'NOT RUN', 'Generic quality probe (added 29 Nov): its own steps (two devices, offline, midnight, large data, logs or a test database) were not executed hands-on in this run' + rel + '.', '', ''
    if BROWSER.search(t) or (files and not vit):
        return 'NOT RUN', f'Browser/fixture or manual leg ({t}); the e2e fixture specs were not run in this lane (no local web export), and no hosted equivalent was executed for this exact row.', '', ''
    if not vit:
        return 'NOT RUN', 'Row names no executable test file; not exercised hands-on in this run.', '', ''
    missing = [f for f in vit if f not in res]
    if missing:
        return 'NOT RUN', 'Referenced test file not in the vitest run: ' + ', '.join(missing), '', ''
    bad = [f for f in vit if not res[f]]
    if bad:
        return 'FAIL', 'Referenced test file(s) fail at this commit (strict for testing/v4): ' + ', '.join(bad), f'{RUN}/vitest-v4-strict.json', ''
    return 'PASS', 'Browserless: referenced test file(s) pass at 605aba0f (testing/v4 in V4_STRICT mode): ' + ', '.join(vit), f'{RUN}/vitest-unit.json; {RUN}/vitest-component.json; {RUN}/vitest-v4-strict.json', ''
RM = {
 'coach-w3-money-SC-013': ('Performance and reliability', 'After a credit note the UPI card still offered the old amount until the invoice was reopened.', 'Reload the payment target after any money change.', 'High', 'Small', S('coach-w3-money-SC-013--credit-saved')),
 'coach-w3-money-SC-012': ('Content and wording', 'Receipt and reversal times shown as raw UTC ISO strings.', 'Show local date and time (Asia/Kolkata).', 'Medium', 'Small', S('coach-w3-money-SC-012--reversed')),
 'coach-w3-money-SC-011': ('Usability and flow', 'Payment amount errors show as a toast at the top, not next to the field.', 'Show the message under Amount.', 'Medium', 'Small', S('fee-receipts-Q20--amount-invalid-2')),
 'coach-w3-money-SC-029': ('Trust, privacy and safety', 'Parents cannot reach the UPI pay screen, so the "I have paid" claim flow is unused.', 'Mount the parent pay card on the connected child.', 'High', 'Medium', S('coach-w3-money-SC-001--parent-home')),
}
SEC = re.compile(r'^(Authorization/Security|Security|Privacy|Permissions)$')
rows = list(csv.DictReader(open('testing/test-pack/scenarios.csv', newline='')))
fields = list(rows[0].keys())
out = []
for r in rows:
    if r['test_id'] not in lane: continue
    st = None
    for kind, key, s, a, e, i in H:
        if (kind == 'id' and r['test_id'] == key) or (kind == 'st' and re.search(key, r['steps'])):
            st = (s, a, e, i); break
    if not st: st = default(r)
    s, a, e, i = st
    if e and 'screenshots' in e:
        for p in re.findall(r'(testing/\S+?\.png)', e): assert os.path.exists(p), p
    if r['test_id'] in RM:
        m = RM[r['test_id']]; r.update(remark_category=m[0], remark=m[1], suggestion=m[2], impact=m[3], effort=m[4], remark_evidence=m[5], remark_by='Claude Code Q20')
    r.update(tester_status=s, actual_result=a, tester_evidence=e, issue_id=i, environment=ENV, commit_sha=SHA, date=DATE)
    out.append(r)
# moved-out rows finished with evidence (kept in results only, not written to the pack)
moved = [dict({k: '' for k in fields}, test_id='coach-w4-business-SC-018', feature='coach-w4-business', test_type='Unit', tester_status='PASS', actual_result='Moved to Q24; done before the scope change. Hands-on S-03: blank class name refused "Enter a class name, up to 100 characters."; Pinch pots 17:00 with Ria/Aarav/Kiara Test, double click Create: one batch, 3 children, one class 17:00-18:00, lands on attendance "0/3 marked".', tester_evidence=S('coach-w4-business-SC-018--blank-refused')+'; '+S('coach-w4-business-SC-018--before')+'; '+S('coach-w4-business-SC-018--after'), environment=ENV, commit_sha=SHA, date=DATE)]
with open(f'{RUN}/results.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=fields + ['status', 'evidence_file']); w.writeheader()
    for r in out + moved:
        w.writerow(dict(r, status=r['tester_status'], evidence_file=(r['tester_evidence'].split('; ')[0] if r['tester_evidence'] else '')))
# write pack in place, preserving other rows byte-identical
raw = open('testing/test-pack/scenarios.csv', newline='').read()
lines = raw.splitlines(keepends=True)
byid = {r['test_id']: r for r in out}
buf = io.StringIO(); rdr = csv.reader(io.StringIO(raw))
# rebuild line by line with csv parsing to handle multi-line fields
outtxt = []; pos = 0
src = io.StringIO(raw, newline=''); reader = csv.reader(src)
header = next(reader); start = src.tell()
outtxt.append(raw[:start])
while True:
    p0 = src.tell()
    try: rec = next(reader)
    except StopIteration: break
    p1 = src.tell(); seg = raw[p0:p1]
    if rec and rec[0] in byid:
        s = io.StringIO(); csv.writer(s, lineterminator=seg[len(seg.rstrip('\r\n')):] or '\n').writerow([byid[rec[0]].get(h, '') for h in header]); seg = s.getvalue()
    outtxt.append(seg)
open('testing/test-pack/scenarios.csv', 'w', newline='').write(''.join(outtxt))
import collections
print(len(out), collections.Counter(r['tester_status'] for r in out))
