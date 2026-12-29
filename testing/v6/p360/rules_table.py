"""P360: RULES.md and RESULTS.csv of the rules V6-R-01 to 74, from the two audits. python3 testing/v6/p360/rules_table.py <folder with result-A.csv, result-B.csv, browser-github.txt, unit/component/other json> """
import collections, csv, glob, json, os, re, sys
R = sys.argv[1]; N = 'testing/results/2026-12-28/Q360g-v66-rules-01-74'; E = N + '/evidence'; SHA = '20822620'
rows = [r for n in 'AB' for r in csv.DictReader(open(f'{R}/result-{n}.csv'))]; assert len({r['rule'] for r in rows}) == 74
ok = lambda s: s.replace('|', '/').replace('\n', ' ').strip()
DEF = {'V6-R-73': ('QA-DEF-15050', 'rule-73'), 'V6-R-49': ('QA-DEF-15051', 'rule-49'), 'V6-R-46': ('QA-DEF-15052', ''), 'V6-R-41': ('QA-DEF-15053', ''), 'V6-R-06': ('QA-DEF-15053', '')}
cited = sorted({m for r in rows for m in re.findall(r'(?:tests|testing/v6)/[\w./+-]+\.(?:spec|test)\.tsx?', r['proof'])}); res = collections.defaultdict(lambda: [0, 0, ''])
for l in open(f'{R}/browser-github.txt'):
    s, x = l.rstrip('\n').split('  ', 1); f = x.split(' › ')[0]; res[f][0] += 1; res[f][1] += s != 'PASS'; res[f][2] = 'GitHub run 52390683885, the same tree 00dd23f85'
for j in ('unit', 'component', 'other', 'other2'):
    for t in json.load(open(f'{R}/{j}.json'))['testResults']:
        f = t['name'].split('/next/')[1]; res[f] = [len(t['assertionResults']), sum(a['status'] != 'passed' for a in t['assertionResults']), 'P360, on 20822620b']
with open(f'{E}/cited-tests.txt', 'w') as o:
    for f in cited: n, bad, by = res[f]; assert n, f; o.write(f"{'FAIL' if bad else 'PASS'}  {f}  {n} tests, {bad} failed  ({by})\n")
out, n = [], collections.Counter()
for r in rows:
    n[r['rule']] += 1; st = r['status']; d, pic = DEF.get(r['rule'], ('', '')) if st == 'FAIL' else ('', '')
    probes = sorted({f'{E}/{m}.txt' for m in re.findall(r'rules-[abc]-[a-z]+', r['proof']) if os.path.exists(f'{E}/{m}.txt')})
    if re.search('rules-(?:a-logic|b-words|c-onepage)', r['proof']): probes.append(f'{E}/probes-code.txt')
    ev = probes + ([f'{E}/cited-tests.txt'] if re.search(r'(?:spec|test)\.tsx?', r['proof']) else []) + ([f'{E}/pictures/{pic}.png'] if pic else [])
    out.append([f"Q360G-R{r['rule'][-2:]}-{n[r['rule']]}", f"01-PRODUCT-SPEC {r['rule']}", 'Coach', 'V6.6, proof of the rules', 'Whole app: browser, components, disposable database', ok(r['claim']), 'Opened the test and judged whether it fails when the claim is broken; ' + ('ran a probe of this lane' if r['kind'] == 'own probe' else 'ran it'), ok(r['proof'])[:900], st, '; '.join(x for x in (d, ok(r['reason'])) if x) if st != 'PASS' else '', '; '.join(ev), 'S4' if st == 'FAIL' else '', SHA])
with open(f'{N}/RESULTS.csv', 'w', newline='') as f: w = csv.writer(f); w.writerow('row_id plan_ref persona phase surface expected_before_run steps actual status reason_if_not_pass evidence severity_guess build_sha'.split()); w.writerows(out)
c = collections.Counter(r['status'] for r in rows); k = collections.Counter(r['kind'] for r in rows); worst = {q: next(s for s in ('FAIL', 'NOT RUN', 'PASS') if any(r['status'] == s for r in rows if r['rule'] == q)) for q in sorted({r['rule'] for r in rows})}
with open(f'{N}/RULES.md', 'w') as o:
    o.write(f"# Rules V6-R-01 to V6-R-74: what proves each one\n\nP360, 28 Dec 2026, on `v6.6/development` {SHA}b. Each rule is split into its claims. A proof is a test that fails when the claim is broken, or a probe of this lane; TRACE.csv was not taken at its word. {len(rows)} claims: {c['PASS']} PASS, {c['FAIL']} FAIL, {c['NOT RUN']} NOT RUN. Proved by a test TRACE names: {k['named']}; by another test: {k['other']}; by a probe of this lane: {k['own probe']}. Every cited test ran on this tree: [cited-tests.txt](evidence/cited-tests.txt). Not tested, parked by the founder: more courses and lessons, words in local languages.\n\nRules with every claim PASS: {sum(v == 'PASS' for v in worst.values())}. FAIL: {', '.join(q for q, v in worst.items() if v == 'FAIL')}. A claim NOT RUN: {', '.join(q for q in worst if any(r['rule'] == q and r['status'] == 'NOT RUN' for r in rows))}.\n\n| Rule | Claim | Proof | From | Status | Reason or remark |\n|---|---|---|---|---|---|\n")
    for r in rows: d = DEF.get(r['rule'], ('',))[0] + ': ' if r['status'] == 'FAIL' else ''; o.write(f"| {r['rule']} | {ok(r['claim'])} | {ok(r['proof'])} | {r['kind']} | {r['status']} | {d}{ok(r['reason'])} |\n")
print(c, k, collections.Counter(worst.values()), len(cited), 'cited files')
