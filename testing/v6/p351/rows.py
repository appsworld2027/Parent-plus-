"""P351: RESULTS.csv of one round of probes, from their output and from EXPECTED.md. From the repository root: python3 testing/v6/p351/rows.py <a, b ...>"""
import csv, re, collections, sys
ROUND = sys.argv[1]
A, L = 'testing/results/2026-12-28/Q351-v66-acceptance/EXPECTED.md', {'a': 'testing/results/2026-12-28/Q351a-v66-early-probes', 'b': 'testing/results/2026-12-28/Q351b-v66-join-1', 'c': 'testing/results/2026-12-28/Q351c-v66-join-2', 'd': 'testing/results/2026-12-28/Q351d-v66-join-3', 'e': 'testing/results/2026-12-28/Q351e-v66-accept-1', 'f': 'testing/results/2026-12-28/Q351f-v66-subjects'}[ROUND]
exp = {m[0]: m[1:] for m in re.findall(r'^\| ([0-9R][\w-]*) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+) \| (?:M|D|P|M\+P) \|$', open(A).read(), re.M)}
SRC = {'back': ('Way-back files of v6.6/database, disposable database in memory', '607ce1c5'), 'db': ('Database files of v6.6/database, disposable database in memory', '607ce1c5'), 'memory': ('Rules of v6.6/review (src/v6/memory)', '50ee7e09'), 'sorting': ('Rules of v6.6/review and v6.6/ai, no service asked', '50ee7e09'), 'safety': ('Safety words as v6.6/ai and v6.6/review use them', '13e931bb'), 'race': ('Database files of v6.6/database, real PostgreSQL 16', '607ce1c5')}
if ROUND == 'b':  # v6.6/join a15b9f9f3, the first joined state
    SRC = {k: (w, 'a15b9f9f') for k, w in {'db': 'Database files of the joined state, disposable database in memory', 'back': 'Way-back files of the joined state, disposable database in memory', 'memory': 'Rules of the joined state (src/v6/memory)', 'sorting': 'Rules of the joined state, no service asked', 'safety': 'Safety words of the joined state', 'bar': 'The joined app in Chromium, answers from fixtures'}.items()}
if ROUND == 'c':  # v6.6/join aa9857f73
    SRC = {k: (w, 'aa9857f7') for k, w in {'db': 'Database files of the joined state, disposable database in memory', 'back': 'Way-back files of the joined state, disposable database in memory', 'memory': 'Rules of the joined state (src/v6/memory)', 'sorting': 'Rules of the joined state, no service asked', 'safety': 'Safety words of the joined state'}.items()}
if ROUND == 'd':  # v6.6/join 61d443072
    SRC = {k: (w, '61d44307') for k, w in {'memory': 'Rules of the joined state (src/v6/memory)', 'sorting': 'Rules of the joined state, no service asked', 'safety': 'Safety words of the joined state'}.items()}
UI = ('bar',)
DEF = {('sorting', '07-9'): ('QA-DEF-15031', 'S4'), ('bar', 'R75'): ('QA-DEF-15030', 'S4'), ('sorting', '44-4'): ('QA-DEF-15025', 'S2'), ('safety', '44-4'): ('QA-DEF-15025', 'S2'), ('sorting', '44-7'): ('QA-DEF-15026', 'S3'), ('db', '10-2'): ('QA-DEF-15027', 'S3'), ('sorting', '10-2'): ('QA-DEF-15028', 'S3'), ('memory', '07-8'): ('QA-DEF-15029', 'S4')}
if ROUND == 'e':  # v6.6/join-next 6fac2f9f4, all screens
    REAL = 'The built app in Chromium on real local sign-in, API and database; '
    SRC = {k: (w, '6fac2f9f') for k, w in {'accept': REAL + 'test camera and microphone; the file store is a stand-in', 'voice': REAL + 'speech and AI service are stand-ins', 'walk2': REAL + 'AI switched off', 'walk3': REAL + 'a class that is running', 'kept': REAL + 'what stays of a video', 'bar': 'The built app in Chromium, answers from fixtures', 'db': 'Database files, disposable database in memory', 'back': 'Way-back files, disposable database in memory', 'memory': 'Rules (src/v6/memory)', 'sorting': 'Rules, no service asked', 'safety': 'Safety words'}.items()}
    UI = ('accept', 'voice', 'walk2', 'walk3', 'kept', 'bar')
if ROUND == 'f':  # v6.6/join-next 6aac27212, three more subjects
    SRC = {f'{sub}-{k}': (f'{sub}: the built app in Chromium on real local sign-in, API and database; stand-ins for speech, AI and the file store', '6aac2721') for sub in ('drawing', 'phonetics', 'football') for k in ('accept', 'voice', 'walk2', 'walk3')}
    UI = tuple(SRC)
if ROUND == 'd': DEF[('sorting', '10-2')] = DEF[('memory', '07-8')] = ('QA-DEF-15032', 'S3')
SHOTS = {'accept': ('a1-last-time', 'video-check', 'b1-share', 'b1-rehans-parent', 'b1-shared', 'c1-rehan', 'c1-history', 'c1-teaching'), 'voice': ('v1-check', 'v1-saved', 'v1-plan', 'v6-class', 'v6-road'), 'walk2': ('w2-ready', 'w2-saved', 'w2-rehan'), 'walk3': ('w4-home',), 'kept': ('k1-saved',), 'bar': ('bar-320', 'bar-320-large')} if ROUND == 'e' else {f'{x}-accept': (f'{x}-video-check', f'{x}-b1-rehans-parent', f'{x}-c1-history') for x in ('drawing', 'phonetics', 'football')} | {f'{x}-voice': (f'{x}-v1-check', f'{x}-v6-class') for x in ('drawing', 'phonetics', 'football')} | {f'{x}-walk2': (f'{x}-w2-saved',) for x in ('drawing', 'phonetics', 'football')} | {f'{x}-walk3': (f'{x}-w4-home',) for x in ('drawing', 'phonetics', 'football')} if ROUND == 'f' else {}
MARK = {'a': 'E', 'e': 'ACC'}.get(ROUND, ROUND.upper())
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
        out.append([f'Q351{MARK}-{row}-{src}', f'10-V6.6-CHANGES {ref.strip()}; row {row}', persona.strip(), 'V6.6, before the screens' if ROUND == 'a' else {'b': 'V6.6, first joined state', 'c': 'V6.6, second joined state', 'd': 'V6.6, third joined state', 'e': 'V6.6, acceptance, all screens', 'f': 'V6.6, acceptance, other subjects'}[ROUND], where + ('' if src in UI else '; not the screen'), expected.strip(), ('In the browser: ' if src in UI else 'Asked the rules or the database directly for: ') + steps.strip(), f'{len(checks) - len(bad)} of {len(checks)} checks as expected' + ('. Not: ' + ' / '.join(re.sub(r'\s+', ' ', b).strip()[:160] for b in bad[:6]) if bad else ''), 'FAIL' if bad else 'PASS', d[0] if bad else '', f'{L}/evidence/{src}.txt' + (''.join(f'; {L}/evidence/{x}.png' for x in SHOTS.get(src, ('bar-320', 'bar-320-large', 'bar-430-Feedback', 'record-pressed'))) if src in UI else ''), d[1] if bad else '', sha])
with open(f'{L}/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow('row_id plan_ref persona phase surface expected_before_run steps actual status reason_if_not_pass evidence severity_guess build_sha'.split()); w.writerows(out)
print(len(out), collections.Counter(r[8] for r in out)); print([r[0] for r in out if r[8] == 'FAIL'])
