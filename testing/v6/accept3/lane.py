"""P303: joins the testers' parts into RESULTS.csv, checks columns, statuses, evidence files and that all 49 rules, 12 stages and 13 kinds have a row."""
import csv, glob, os, re, sys
L='testing/results/2026-12-24/Q303-v6-accept-3/'; C='row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(',')
rows, bad = [], []
for f in sorted(glob.glob(L+'parts/?.csv')):
    r = csv.DictReader(open(f, encoding='utf-8'))
    if r.fieldnames != C: bad.append(f'{f}: columns {r.fieldnames}')
    rows += list(r)
ids = [r['row_id'] for r in rows]
bad += [f'twice {i}' for i in {i for i in ids if ids.count(i) > 1}]
for r in rows:
    if r['status'] not in ('PASS','FAIL','BLOCKED','NOT APPLICABLE','NOT RUN'): bad.append(f"{r['row_id']} status {r['status']}")
    if r['status'] != 'PASS' and not r['reason_if_not_pass'].strip(): bad.append(f"{r['row_id']} no reason")
    ev = [e.strip() for e in re.split(r'[;|]', r['evidence']) if e.strip()]
    if r['status'] == 'PASS' and not ev: bad.append(f"{r['row_id']} PASS without evidence")
    bad += [f"{r['row_id']} missing {e}" for e in ev if not os.path.exists(e)]
refs = ' '.join(r['plan_ref'] for r in rows)
for k, n in (('V6-R', 49), ('V6-STG', 12), ('V6-PER', 13)): bad += [f'no row for {k}-{i:02d}' for i in range(1, n+1) if f'{k}-{i:02d}' not in refs]
key = lambda r: (0 if '-R' in r['row_id'] else 1 if 'STG' in r['row_id'] else 2 if 'PER' in r['row_id'] else 3, r['row_id'])
if '--write' in sys.argv:
    with open(L+'RESULTS.csv', 'w', newline='', encoding='utf-8') as f: w = csv.DictWriter(f, C); w.writeheader(); w.writerows(sorted(rows, key=key))
print(len(rows), 'rows;', {s: sum(r['status'] == s for r in rows) for s in {r['status'] for r in rows}}); print('\n'.join(bad) or 'no problems')
