#!/usr/bin/env python3
"""Audits every feature slug under docs/product/ for the Coach Plus test pack and prints a Markdown coverage table.
Checks: SCENARIOS.csv exists; the 13 categories of docs/quality/test-plans/README.md are each represented; TEST_DATA.csv has
>= 50 records; testing/workbooks/<slug>.xlsx exists; the slug is in scripts/build-test-pack.py FEATURES.
PASS counts only rows whose status is PASS. Usage (repo root): python3 docs/archive/scripts/audit-coach-plus-coverage.py"""
import csv, os, re, glob, collections
CATS = {  # category -> test_type keywords (lowercase substrings)
 'happy': ['acceptance','functional','smoke','happy'], 'negative': ['validation','negative'], 'boundary': ['boundary'],
 'permissions/privacy': ['authorization','security','privacy','permission'], 'integration': ['integration','database'],
 'regression': ['regression'], 'performance': ['performance'], 'reliability': ['reliability','observability'],
 'accessibility': ['accessibility','usability','ui state'], 'failure/recovery': ['failure'],
 'data integrity': ['data integrity','database'], 'concurrency': ['concurrency'], 'device': ['compatibility','device','localization']}
ALIAS = {}  # child-card and trial-requests now hold the former coach-plus-child-card and coach-plus-trial-waitlist rows (merged 30 Nov 2026)
feat = open('scripts/build-test-pack.py', encoding='utf-8').read()
in_feat = set(re.findall(r"F\('([a-z0-9-]+)'", feat))
rows_out, bad = [], []
tot = collections.Counter()
for d in sorted(glob.glob('docs/product/*/')):
    slug = os.path.basename(d.rstrip('/'))
    if slug in ('checkpoints', 'coach-plus') or not (os.path.exists(d + 'ACCEPTANCE.md') or os.path.exists(d + 'SCENARIOS.csv')): continue
    sc = d + 'SCENARIOS.csv'
    rows = list(csv.DictReader(open(sc, encoding='utf-8'))) if os.path.exists(sc) else []
    types = [r['test_type'].lower() for r in rows]
    miss = [c for c, kws in CATS.items() if not any(k in t for t in types for k in kws)] if slug not in ALIAS else []
    ex = d + 'EXCLUSIONS.md'  # lines like "- boundary: reason (>= 15 chars)"; the README allows excluding a category with a stated reason
    excluded = set(m.group(1).strip().lower() for l in (open(ex, encoding='utf-8').read().splitlines() if os.path.exists(ex) else []) for m in [re.match(r'^- ([a-z /]+): (.{15,})$', l)] if m)
    miss = [c for c in miss if c not in excluded]
    td = d + 'TEST_DATA.csv'; n_td = len(list(csv.DictReader(open(td, encoding='utf-8')))) if os.path.exists(td) else 0
    st = collections.Counter(r['status'].strip().upper() or 'NOT RUN' for r in rows)
    wb = os.path.exists(f'testing/workbooks/{slug}.xlsx')
    gaps = [g for g, c in [('no SCENARIOS.csv', not rows), (f'missing categories: {", ".join(miss)}', rows and miss), (f'TEST_DATA {n_td} < 50', n_td < 50 and slug not in ALIAS), ('no workbook', not wb), ('not in build-test-pack FEATURES', slug not in in_feat and slug not in ALIAS)] if c]
    other = sum(v for k, v in st.items() if k not in ('PASS', 'NOT RUN', 'BLOCKED'))
    rows_out.append((slug, len(rows), st['PASS'], st['NOT RUN'], st['BLOCKED'], other, '; '.join(gaps) or 'complete'))
    for k, v in (('n', len(rows)), ('p', st['PASS']), ('r', st['NOT RUN']), ('b', st['BLOCKED']), ('o', other)): tot[k] += v
    if gaps: bad.append(slug)
print('| Feature | Scenarios | PASS | NOT RUN | BLOCKED | Other | Gaps |\n|---|---|---|---|---|---|---|')
for r in rows_out: print('| ' + ' | '.join(map(str, r)) + ' |')
print(f"| **Total ({len(rows_out)} features)** | {tot['n']} | {tot['p']} | {tot['r']} | {tot['b']} | {tot['o']} | {len(bad)} feature(s) with gaps |")
