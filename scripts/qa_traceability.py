#!/usr/bin/env python3
"""Traceability matrix (docs/quality/QA_MASTER.md section 4): one row per feature folder, generated from the repository, never hand-edited.
Chain: requirement (ACCEPTANCE.md) -> feature -> scenarios (SCENARIOS.csv) -> pack rows -> automated test files -> recorded status.
Statuses are copied, never upgraded: scenarios with no recorded result stay NOT RUN.
Usage: python3 scripts/qa_traceability.py   (writes docs/quality/TRACEABILITY.csv)"""
import csv, glob, os, re, subprocess, collections
rows = list(csv.DictReader(open('testing/test-pack/scenarios.csv', encoding='utf-8')))
pack = {r['test_id']: r for r in rows}
files = [f for f in subprocess.check_output(['git', 'ls-files', 'tests', 'e2e', 'testing/v4plus', 'qa'], text=True).split('\n') if re.search(r'\.(ts|tsx|mjs|py)$', f)]
text = {f: open(f, encoding='utf-8', errors='ignore').read() for f in files}
STATUSES = ['PASS', 'FAIL', 'BLOCKED', 'NOT RUN', 'NOT APPLICABLE']
def norm(s):
    s = (s or '').strip().upper()
    return s if s in STATUSES else ('NOT RUN' if not s else 'OTHER')
out = []
for d in sorted(glob.glob('docs/product/*/')):
    slug = os.path.basename(d.rstrip('/'))
    sc = os.path.join(d, 'SCENARIOS.csv')
    ids = [r['test_id'].strip() for r in csv.DictReader(open(sc, encoding='utf-8'))] if os.path.exists(sc) else []
    ids = [i for i in ids if i]
    st = collections.Counter()
    for i in ids:
        r = pack.get(i)
        st[norm((r or {}).get('tester_status') or (r or {}).get('prior_recorded_status')) if r else 'NOT IN PACK'] += 1
    pat = re.compile('|'.join(re.escape(i) for i in set(ids))) if ids else None
    hit = [f for f, t in text.items() if (pat and pat.search(t)) or slug in t]
    out.append([slug, 'yes' if os.path.exists(d + 'ACCEPTANCE.md') else 'no', len(ids), len(set(ids)),
                st['NOT IN PACK'], len(hit), *[st[s] for s in STATUSES], st['OTHER'],
                'TRACED' if ids and hit and os.path.exists(d + 'ACCEPTANCE.md') else ('GAP: ' + ', '.join(x for x, ok in (('no ACCEPTANCE.md', os.path.exists(d + 'ACCEPTANCE.md')), ('no scenarios', bool(ids)), ('no automated test references', bool(hit))) if not ok))])
with open('docs/quality/TRACEABILITY.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['feature', 'acceptance_md', 'scenario_rows', 'distinct_ids', 'ids_not_in_pack', 'automated_test_files', *['pack_' + s.lower().replace(' ', '_') for s in STATUSES], 'pack_other', 'trace_status']); w.writerows(out)
c = collections.Counter(r[-1].split(':')[0] for r in out)
print(len(out), 'features;', dict(c), '; pack statuses totals:', {s: sum(r[6 + i] for r in out) for i, s in enumerate(STATUSES)})
