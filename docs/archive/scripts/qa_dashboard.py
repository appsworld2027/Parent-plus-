#!/usr/bin/env python3
"""Q6 QA executive dashboard: HTML + Excel from the master pack and dated QA runs.
Usage: python3 docs/archive/scripts/qa_dashboard.py testing/archive/2026-12-05"""
import csv, collections, html, sys
from pathlib import Path
from openpyxl import Workbook

out = Path(sys.argv[1] if len(sys.argv) > 1 else 'testing/archive/2026-12-05')
pack = list(csv.DictReader(open('testing/test-pack/scenarios.csv')))
prior = collections.Counter((r['prior_recorded_status'] or 'NOT RUN') for r in pack)
by_area = collections.defaultdict(collections.Counter)
for r in pack:
    by_area[r['area']][r['prior_recorded_status'] or 'NOT RUN'] += 1

# Hosted runs 5 Dec (headless Chrome against the Vercel preview, fixture transport)
runs = [
    ('Q6', 'cross-cutting (a11y, responsive, timing, keyboard)', 12, 12, 0, '8caff921', 'testing/archive/2026-12-05/Q6-hosted/cross-cutting/'),
    ('Q6', 'headless-live (sign-in, signup, recovery validation)', 16, 16, 0, '8caff921', 'testing/archive/2026-12-05/Q6-hosted/'),
    ('Q6', 'Coach V1-V4 journeys', 6, 6, 0, '8caff921', 'testing/archive/2026-12-05/Q6-hosted/screenshots/'),
    ('Q10', 'Parent app journeys', 13, 11, 2, '5ce2e185', 'testing/archive/2026-12-05/Q10-parent-hosted/screenshots/'),
]
executed = sum(r[2] for r in runs); passed = sum(r[3] for r in runs); failed = sum(r[4] for r in runs)

defects = [
    ('QA-DEF-501', 'S2', 'Coach', 'Second coach sign-in deletes first coach drafts instead of parking 7 days (SS-06)', 'Open - build lane'),
    ('QA-DEF-201', 'S2', 'Coach', 'Two "My week" cards on Today/tabs, one stuck loading; breaks S-16 in CI', 'Open - confirmed hosted'),
    ('QA-DEF-502', 'S2', 'Parent', 'Save child off-screen at 1280x800; dialog does not scroll', 'Open - confirmed hosted, pinned QA-PAR-008'),
    ('QA-DEF-503', 'S2', 'Parent', 'axe critical: child tablist holds a non-tab button', 'Open - confirmed hosted'),
    ('QA-DEF-301', 'S2', 'Tooling', 'QA cleanup RPC misses payment settings and fee plan versions', 'Open'),
    ('QA-DEF-504', 'S3', 'Both', 'axe serious: accessible name does not contain visible label (17 nodes)', 'Open - confirmed hosted'),
    ('QA-DEF-509', 'S3', 'Both', 'Touch targets under 24px (Parent Home 5, Explore 1, Coach Today 1)', 'Open'),
    ('QA-DEF-601', 'S3', 'Parent', 'Empty child name also shows "Retry family connection"', 'Open - pinned QA-PAR-007'),
    ('QA-DEF-302', 'S3', 'Coach', 'Menu rows route to tabs, not v4 dedicated views', 'Suspected'),
    ('QA-DEF-505', 'S3', 'Both', 'Floating button overlaps first bottom tab', 'Open'),
    ('QA-DEF-507', 'S3', 'Coach', 'Fees month chips include a future month vs v4', 'Open'),
    ('QA-DEF-508', 'S3', 'Coach', 'Post layout and subtitle differ from v4', 'Open'),
    ('QA-DEF-202', 'S4', 'Coach', '"Families could not load" under fixture transport', 'Open - likely fixture gap'),
]
sev = collections.Counter(d[1] for d in defects)
remarks = collections.Counter()
p10 = out / 'Q10-parent-results.csv'
if p10.exists():
    for r in csv.DictReader(open(p10)):
        if r['remark_category']:
            remarks[r['remark_category']] += 1
remarks['accessibility'] += 3  # QA-DEF-503/504/509 audit remarks
remarks['prototype-parity'] += 4  # QA-DEF-302/505/507/508
readiness = 'NOT READY' if sev['S1'] or sev['S2'] else 'READY WITH NOTES'

wb = Workbook(); ws = wb.active; ws.title = 'Summary'
for row in [('QA executive dashboard', '5 Dec 2026 (Q6)'), ('Founder-testing readiness', readiness),
            ('Pack scenarios', len(pack)), ('Hosted tests executed 5 Dec', executed), ('Passed', passed),
            ('Failed (known defects, pinned)', failed), ('Pass rate', f'{passed/executed:.0%}'),
            ('Pack rows with recorded PASS', prior['PASS'])] + [(f'Open {k}', v) for k, v in sorted(sev.items())]:
    ws.append(row)
for name, header, rows in [
    ('Coverage', ('Area', 'PASS', 'FAIL', 'NOT RUN', 'NOT APPLICABLE', 'Total'),
     [(a, c['PASS'], c['FAIL'], c['NOT RUN'], c['NOT APPLICABLE'], sum(c.values())) for a, c in sorted(by_area.items())]),
    ('Hosted runs', ('Lane', 'Suite', 'Run', 'Pass', 'Fail', 'Served SHA', 'Evidence'), runs),
    ('Defects', ('ID', 'Severity', 'App', 'Summary', 'Status'), defects),
    ('Remarks', ('Category', 'Count'), sorted(remarks.items()))]:
    s = wb.create_sheet(name); s.append(header)
    for r in rows: s.append(r)
wb.save(out / 'QA_Executive_Dashboard.xlsx')

e = html.escape
def table(h, rows):
    return '<table><tr>' + ''.join(f'<th>{e(str(x))}</th>' for x in h) + '</tr>' + ''.join(
        '<tr>' + ''.join(f'<td>{e(str(x))}</td>' for x in r) + '</tr>' for r in rows) + '</table>'
tiles = [('Readiness', readiness), ('Pack scenarios', len(pack)), ('Hosted tests', executed),
         ('Pass rate', f'{passed/executed:.0%}'), ('Open S2', sev['S2']), ('Open S3', sev['S3'])]
page = f"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QA Dashboard</title><style>
:root{{--bg:#fff;--fg:#1a1a1a;--mut:#666;--card:#f4f4f2;--bad:#b3261e}}
@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{--bg:#161616;--fg:#eee;--mut:#aaa;--card:#242424;--bad:#ff8a80}}}}
body{{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif;margin:0;padding:16px;max-width:1000px;margin:auto}}
.tiles{{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}}
.t{{background:var(--card);border-radius:10px;padding:12px}}.t b{{display:block;font-size:22px}}.t span{{color:var(--mut);font-size:13px}}
table{{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0 24px;display:block;overflow-x:auto}}
th,td{{text-align:left;padding:6px 8px;border-bottom:1px solid var(--card)}}h2{{margin-top:28px}}
</style></head><body><h1>QA dashboard · 5 Dec 2026</h1>
<p>Hosted Vercel preview of MM/development, headless Chrome. Fixture transport: the app bundle is real, data is fictional and in-browser.</p>
<div class="tiles">{''.join(f'<div class="t"><b>{e(str(v))}</b><span>{e(k)}</span></div>' for k, v in tiles)}</div>
<h2>Open defects</h2>{table(('ID','Sev','App','Summary','Status'), defects)}
<h2>Hosted runs</h2>{table(('Lane','Suite','Run','Pass','Fail','SHA','Evidence'), runs)}
<h2>Coverage by area (recorded status in master pack)</h2>{table(('Area','PASS','FAIL','NOT RUN','N/A','Total'), [(a, c['PASS'], c['FAIL'], c['NOT RUN'], c['NOT APPLICABLE'], sum(c.values())) for a, c in sorted(by_area.items())])}
<h2>Expert remarks by category</h2>{table(('Category','Count'), sorted(remarks.items()))}
<p>Readiness is NOT READY while any S1/S2 defect is open. Not covered: real-backend writes, OTP/recovery email, payments, real devices, screen readers.</p>
</body></html>"""
(out / 'QA_Executive_Dashboard.html').write_text(page)
print(readiness, len(pack), executed, passed, failed, dict(sev), dict(remarks))
