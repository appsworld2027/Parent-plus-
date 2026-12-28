"""P351: RESULTS.csv of the early probes, from their output and from EXPECTED.md. From the repository root: python3 testing/v6/p351/rows_early.py"""
import csv, re, collections
A, L = 'testing/results/2026-12-28/Q351-v66-acceptance/EXPECTED.md', 'testing/results/2026-12-28/Q351a-v66-early-probes'
exp = {m[0]: m[1:] for m in re.findall(r'^\| ([0-9R][\w-]*) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+) \| (?:M|D|P|M\+P) \|$', open(A).read(), re.M)}
SRC = {'back': ('Way-back files of v6.6/database, disposable database in memory', '607ce1c5'), 'db': ('Database files of v6.6/database, disposable database in memory', '607ce1c5'), 'memory': ('Rules of v6.6/review (src/v6/memory)', '50ee7e09'), 'sorting': ('Rules of v6.6/review and v6.6/ai, no service asked', '50ee7e09'), 'safety': ('Safety words as v6.6/ai and v6.6/review use them', '13e931bb'), 'race': ('Database files of v6.6/database, real PostgreSQL 16', '607ce1c5')}
DEF = {('sorting', '44-4'): ('QA-DEF-15025', 'S2'), ('safety', '44-4'): ('QA-DEF-15025', 'S2'), ('sorting', '44-7'): ('QA-DEF-15026', 'S3'), ('db', '10-2'): ('QA-DEF-15027', 'S3'), ('sorting', '10-2'): ('QA-DEF-15028', 'S3'), ('memory', '07-8'): ('QA-DEF-15029', 'S4')}
out = []
for src, (where, sha) in SRC.items():
    got = collections.OrderedDict()
    for line in open(f'{L}/evidence/{src}.txt'):
        m = re.match(r'(PASS|FAIL)  (\S+)( \([^)]*\))?  (.*)$', line.rstrip())
        if m: got.setdefault(m[2].rstrip(','), []).append((m[1], (m[3] or '') + ' ' + m[4]))
    for row, checks in got.items():
        if row not in exp: print('no such row', src, row); continue
        ref, persona, steps, expected = exp[row]; bad = [c for s, c in checks if s == 'FAIL']; d = DEF.get((src, row))
        assert not bad or d, (src, row, bad)
        out.append([f'Q351E-{row}-{src}', f'10-V6.6-CHANGES {ref.strip()}; row {row}', persona.strip(), 'V6.6, before the screens', where + '; not the screen', expected.strip(), f'Asked the rules or the database directly for: {steps.strip()}', f'{len(checks) - len(bad)} of {len(checks)} checks as expected' + ('. Not: ' + ' / '.join(re.sub(r'\s+', ' ', b).strip()[:160] for b in bad[:6]) if bad else ''), 'FAIL' if bad else 'PASS', d[0] if bad else '', f'{L}/evidence/{src}.txt', d[1] if bad else '', sha])
with open(f'{L}/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow('row_id plan_ref persona phase surface expected_before_run steps actual status reason_if_not_pass evidence severity_guess build_sha'.split()); w.writerows(out)
print(len(out), collections.Counter(r[8] for r in out)); print([r[0] for r in out if r[8] == 'FAIL'])
