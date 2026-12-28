"""P360: RESULTS.csv from the output of the probes and from EXPECTED.md. From the repository root: python3 testing/v6/p360/rows.py
SOURCES below: evidence file (without .txt) -> what was tested, the commit. DEF: (evidence, row) -> defect, severity. NOTRUN: rows no probe reached, with the status and the reason."""
import collections, csv, json, os, re, sys
D = 'testing/results/2026-12-28/Q360-v66-failures'; J = json.load(open(f"testing/v6/p360/{sys.argv[1] if len(sys.argv) > 1 else 'rounds.json'}")); O = J.get('dir', D)
exp = {m[0]: m[1:] for m in re.findall(r'^\| ([A-K]\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+) \| (?:M|D|P|M\+P) \|$', open(f'{D}/EXPECTED.md').read(), re.M)}
assert len(exp) == 69, len(exp); out, seen = [], set()
def add(row, src, surface, actual, status, why, evidence, sev, sha):
    ref, persona, steps, expected = (x.strip() for x in exp[row]); seen.add(row)
    out.append([f"{J.get('id', 'Q360')}-{row}-{src}", f'10-V6.6-CHANGES 12; row {row} ({ref})', persona, 'V6.6, ' + J['phase'], surface, expected, steps, actual, status, why, evidence, sev, sha])
for src, (surface, sha) in J['sources'].items():
    got = collections.OrderedDict()
    for line in open(f'{O}/evidence/{src}.txt'):
        m = re.match(r'(PASS|FAIL)  ([A-K]\d+)\S*\s+(.*)$', line.rstrip())
        if m: got.setdefault(m[2], []).append((m[1], m[3]))
    for row, checks in got.items():
        bad = [c for s, c in checks if s == 'FAIL']; note = J['noted'].get(f'{src} {row}', ''); seen_bad = bad; bad = [b for b in bad if not note or note[0] not in b]; d = J['defects'].get(f'{src} {row}'); assert not bad or d, (src, row, bad); assert bad or not d, ('no failure any more', src, row)
        shots = [f'{O}/evidence/{x}.png' for x in (d or ['', '', []])[2]] or [x for x in [f'{O}/evidence/pictures/{src}-{row}.png'] if os.path.exists(x)]
        add(row, src, surface, f'{len(checks) - len(bad)} of {len(checks)} checks as expected' + (f'. Noted, not failed: {note[1]}' if note else '') + ('. Not: ' + ' / '.join(b[:220] for b in bad[:4]) if bad else ''), 'FAIL' if bad else 'PASS', d[0] if bad else '', '; '.join([f'{O}/evidence/{src}.txt'] + shots), d[1] if bad else '', sha)
for row, (status, why) in J['others'].items(): add(row, 'open', 'Not tested yet', why, status, why, '', '', J['base'])
if O == D: print('without a result:', [r for r in exp if r not in seen])
with open(f'{O}/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow('row_id plan_ref persona phase surface expected_before_run steps actual status reason_if_not_pass evidence severity_guess build_sha'.split()); w.writerows(out)
print(len(out), collections.Counter(r[8] for r in out), [(r[0], r[9]) for r in out if r[8] == 'FAIL'])
