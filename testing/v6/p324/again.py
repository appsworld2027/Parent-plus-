"""P324: 14990 and 15001 again on 23a9788c7: a second row in the lane, the register, and the handover. Safe to run again; run after rows.py and rows10.py."""
import csv, re
L = 'testing/results/2026-12-26/Q324a-v65-repairs'; EV = L + '/evidence/said-week-23a9788c7.txt'; f = L + '/RESULTS.csv'
rows = [r for r in csv.reader(open(f)) if not r[0].endswith('-again')]
for i, act, st, why, sev in (('14990', 'Today opens, classes renewed, and Classes shows "Not finished yet" with the class', 'PASS', '', ''), ('15001', 'Today still says "Your classes are ready" with an empty schedule', 'FAIL', 'QA-DEF-15001', 'S3')):
    old = next(r for r in rows if r[0] == f'Q324A-{i}'); rows.append([f'Q324A-{i}-again', *old[1:7], act, st, why, EV, sev, '23a9788c7'])
csv.writer(open(f, 'w', newline=''), lineterminator='\n').writerows(rows)
P = 'testing/QA_SESSION_STATE.md'; t = open(P).read()
t = re.sub(r'^(\| QA-DEF-14990 \|.*\| )[^|\n]+( \|)$', r'\1Fixed, retested on 23a9788c7 by P324\2', t, flags=re.M)
if '### Handover of P324' not in t: t = t.rstrip('\n') + '''

### Handover of P324 (26 Dec 2026)
- **Task 1, done:** retest of P319 and P320 (`Q324a-v65-repairs`): 13 of 13 gone (14990 on 23a9788c7). New and still there: 15001.
- **Task 2, first run on 23a9788c7:** `testing/results/2026-12-26/Q321b-v65-section10/RESULTS.csv`: 51 PASS, 8 FAIL, 1 BLOCKED, 23 NOT RUN of 83. New: 15002 to 15007. Next free number 15008.
- **Rulings of P314** stand as dated lines at the end of EXPECTED.md (F1-13, L3-04). Asked and open: F1-05 (offline: "we don't know yet" or "not changed"), L5-03 (no button leads to "Parent view").
- **Next, on P314's next commit:** line 6 (head and pictures of the link), F1-11, C-23, 24, 26, 29, 30, L5-04, the look of Share your page; then L8-04, L8-05, L10-03, 08, 12; L9-01 (`testing/v6/p324/check.sh <folder>` and test:v6) on the last commit; then 15001 to 15007 and what else is repaired.
- **Only a person with a real phone:** L1-02 to L1-05, L2-07, L6-05, L8-07.
- **Tools:** `testing/v6/p324`: run.sh (port, probe, folder, pattern, workers), pub (publish, share, preview, guest), bars and bars.sh (line 8), keep (C-26, line 10), week, voice, paper, address.py (lines 2, 3, 7), rows10.py (results), again.py. Local services: `testing/v6/w7/stack/up.sh <checkout> <new folder>`.
- **Traps:** use a new output folder each time; 502 in the first minute after up.sh; codes and the share sheet need the https name (S2 in pub.probe.ts); a page text with a child's name is refused by the database, so write the text first and add the child after; the QR screen opens Create & share after its file was shared.
'''
open(P, 'w').write(t)
