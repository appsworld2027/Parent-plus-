# Q39: builds results.csv for the RA2 rows and writes them into testing/test-pack/scenarios.csv (other lines byte-identical).
import csv, io, os, json
ROOT = '/home/claude/qa-q34'; D = 'testing/2026-12-06/Q18-R2-A2'; SH = D + '/screenshots/'
SHA = 'df501d016bc8cc68154e77939e5735f4c1d037e6'; DATE = '2026-12-06'
ENV_H = 'Preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n + parentplus-dev, headless Chrome 390x844 (Asia/Kolkata)'
ENV_E = 'Local Playwright e2e on fixture backend (tree = df501d01 product code), headless Chrome; JSON testing/2026-12-06/Q18-R2-A2/vitest/e2e-fixture-shots.json'
ENV_V = 'Local vitest at df501d01 product code; JSON testing/2026-12-06/Q18-R2-A2/vitest/'
os.chdir(ROOT)
lane = {r['test_id']: r for r in csv.DictReader(open('testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv')) if r['r2_lane'] == 'RA2'}
def s(*n): return '; '.join(SH + x + '.png' for x in n)
def e2e(*dirs): return '; '.join(SH + 'e2e--' + x + '.png' for x in dirs)
P, F, NR, NA, B = 'PASS', 'FAIL', 'NOT RUN', 'NOT APPLICABLE', 'BLOCKED'
VT = D + '/vitest/vitest-unit-db.json (278/278); ' + D + '/vitest/vitest-component.json (75/75)'
EJ = D + '/vitest/e2e-fixture-shots.json (40/40)'
from results_table import O
rows = []
for tid in lane:
    rows.append(tid)
missing = [t for t in lane if t not in O]
print('rows', len(lane), 'decided', len([t for t in lane if t in O]), 'missing', len(missing))
default = (NR, 'NOT RUN: round 2 budget (lane RA2, about 2 h; P0 rows first). Not executed at df501d01.', '', '', 'n/a')
src = open('testing/test-pack/scenarios.csv', newline='').read()
lines = src.split('\r\n') if '\r\n' in src else src.split('\n'); nl = '\r\n' if '\r\n' in src else '\n'
hdr = next(csv.reader([lines[0]])); idx = {h: i for i, h in enumerate(hdr)}
out_lines = [lines[0]]; res = []
# rows may span lines? read properly with csv over the whole text, keep raw text for untouched rows
reader = csv.reader(io.StringIO(src, newline=''))
raw = io.StringIO(src, newline='')
records = list(csv.reader(io.StringIO(src, newline='')))
# Rebuild by re-serialising only our rows; other rows keep their exact raw text via positions
import re
buf = io.StringIO(src, newline=''); text = src
# locate raw spans of each record
spans = []; pos = 0; rdr = csv.reader(io.StringIO(src, newline=''))
def raw_records(t):
    i = 0; n = len(t); out = []
    while i < n:
        j = i; inq = False
        while j < n:
            ch = t[j]
            if ch == '"': inq = not inq
            elif not inq and t.startswith(nl, j): break
            j += 1
        out.append(t[i:j]); i = j + len(nl)
        if j >= n: break
    return out
raws = raw_records(src)
newraws = []; changed = 0
for r in raws:
    if not r: newraws.append(r); continue
    rec = next(csv.reader([r]))
    tid = rec[0]
    if tid in lane:
        st, act, ev, iss, env = O.get(tid, default)
        rec[idx['tester_status']] = st; rec[idx['actual_result']] = act; rec[idx['tester_evidence']] = ev; rec[idx['issue_id']] = iss
        rec[idx['environment']] = env; rec[idx['commit_sha']] = SHA; rec[idx['date']] = DATE
        sio = io.StringIO(); csv.writer(sio, lineterminator='').writerow(rec); newraws.append(sio.getvalue()); changed += 1; res.append(rec)
    else: newraws.append(r)
out = nl.join(newraws)
if src.endswith(nl) and not out.endswith(nl): out += nl
open('testing/test-pack/scenarios.csv', 'w', newline='').write(out)
with open(D + '/results.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(hdr); w.writerows(res)
from collections import Counter
print('changed', changed, Counter(r[idx['tester_status']] for r in res))
for r in res:
    if r[idx['tester_status']] in (P, F):
        for p in [x.strip() for x in r[idx['tester_evidence']].split(';') if x.strip().endswith('.png')]:
            if not os.path.exists(p): print('MISSING SHOT', r[0], p)
