"""P326: the follow-up a03e87be4: RESULTS.csv of Q326d-v65-follow, defect statuses, 15015, handover. Safe to run again. From the repository root."""
import csv, os, re
L = 'testing/results/2026-12-26/Q326d-v65-follow'; E = L + '/evidence/'; SHA = 'a03e87be4'; P, F = 'PASS', 'FAIL'
FIX, REAL, DB = 'Built app, answers from fixtures', 'Built app on real local services', 'Real sign-in and REST services, throwaway database with 202612254120'
R = {'D-12': (P, FIX, 'At 320 Paste goes under the field, at 390 it stands beside the whole hint; Show the same; both can be pressed; normal text as before', '', ['paste-and-show.png', 'said-paste.txt']),
'D-13': (P, FIX, 'All five ask for the sheet in the tap, with the right files. Tapped at once was tried on the Instagram story only', '', ['said-safari.txt']),
'D-14': (P, REAL, 'All five say "Publish your page to get a link to share." for 2.3 s and open Your page, whose bar says draft; also with a new class waiting. The file may already have gone out in the tap (ruling on F2-11)', '', ['said-app.txt']),
'K-01': (P, DB, 'Same address, open, after the child joined, after publishing again, after off and on', '', ['own-name.txt']), 'K-02': (P, DB, 'Same address, open, in every case; 8 of 8 times in the same moment as Publish. The rename was written by SQL', '', ['own-name.txt']),
'K-03': (P, REAL, 'Your page, Share your page, Copy, WhatsApp and both codes give the readable address; control: with the child there first another address', '', ['said-app.txt']),
'K-04': (P, DB, 'coach-drawing-....', '', ['own-name.txt']), 'K-05': (P, DB, 'Closed as before; the next publish gives one without the name. The typed address was written by SQL', '', ['own-name.txt']),
'K-06': (P, DB, 'The text is out of the public copy, the address stays', '', ['own-name.txt']), 'K-07': (P, DB, 'All refused; another coach gets another address', '', ['own-name.txt']),
'K-08': (P, DB, 'Second run: no error, no mark changed. The V6.5 lines all hold but L2-06, as expected', '', ['own-name.txt', 'address.txt']),
'S-01': (F, 'The repository at this commit', 'Browser specs of the changed parts: 323 passed. npm run check: green in three parts; in one plain run 1 of 768 unit files fails. The whole test:v6 was not asked for and is NOT RUN', 'QA-DEF-15015', ['check.txt', 'specs.txt'])}
R['S-02'] = (P, 'The repository, a03e87be4 with one file of f23a09672', 'Seeds 1 to 4: four failures without the repair, none with it; npm run check in one plain run exit 0, 11,524 unit and 3,131 component tests passed', '', ['check-with-f23a09672.txt'])
open(E + 'specs.txt', 'w').write('Browser specs page, share-files, identity, access.big-text, academy, account, page-ready, kit on a03e87be4: 323 passed, 0 failed (10.3 min).\n')
rows = re.findall(r'^\| ((?:D|K|S)-\d+) \| (.*) \| Machine \|$', open(L + '/EXPECTED.md').read(), re.M); assert len(rows) == len(R)
with open(L + '/RESULTS.csv', 'w', newline='') as f:
    w = csv.writer(f, lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(','))
    for i, exp in rows:
        st, sur, act, why, ev = R[i]
        for e in ev: assert os.path.exists(E + e), e
        w.writerow([f'Q326D-{i}', 'V6.5 follow-up; ' + i, 'Coach', 'V6.5 follow-up', sur, exp, exp.split(':')[0][:160], act, st, why, '; '.join(E + e for e in ev), 'S3' if st == F else '', SHA if i != 'S-02' else 'f23a09672'])
p = 'testing/QA_SESSION_STATE.md'; t = open(p).read()
for d in ('15012', '15013', '15014'):
    m = re.search(rf'^\| QA-DEF-{d} \|.*$', t, re.M)
    if '**gone**' not in m[0]: t = t.replace(m[0], re.sub(r' \|$', '; **gone** on a03e87be4 (v6/v65-follow) by P326 |', m[0]))
if '| QA-DEF-15015 |' not in t: t = t.replace('<!-- P326 -->', f'| QA-DEF-15015 | S3 | - | tests only | npm run check fails in one plain run: two unit files load Playwright in one process | npx vitest run --project unit --sequence.shuffle.files --sequence.seed=3 tests/curriculum/course-words.test.ts tests/v6-screens-side-by-side.test.ts | Both pass in any order | "Requiring @playwright/test second time": whichever comes second fails, four seeds of four. In three shards they sit apart, so that is green by chance | {E}check.txt | {SHA} | tests/v6-screens-side-by-side.test.ts (47bdcfaf); process["__pw_initiator__"] outlives a file in the pool vmForks | Open |\n<!-- P326 -->')
t = re.sub(r'^(\| QA-DEF-15015 \|.*)\| Open \|$', r'\1| Fixed in f23a09672 (ci/fast-checks); **gone** by P326 |', t, flags=re.M)
H = '''
**Handover of P326 (26 Dec 2026).** Done: task 1 (Q326a, Q326b); task 2, the 83 rows on fc9aa201a with look, bars and suites repeated on 3e3057af8 (`Q326c-v65-final`: 74 PASS, 1 FAIL S4, 1 NOT APPLICABLE, 7 NOT RUN; one page: its SUMMARY.md); the follow-up a03e87be4 (`Q326d-v65-follow`: 12 PASS, 1 FAIL: QA-DEF-15015, repaired in f23a09672 and retested). NOT RUN: the seven phone rows, anything hosted, the whole test:v6 on a03e87be4. L2-06 of section 10 is replaced by the founder's decision "Keep link working": `p324/address.py` still asks for the old behaviour in that one line. Next free defect number 15016. How to run it all again: `testing/v6/w7/stack/up.sh`, then `testing/v6/p326/final.sh <new folder>`; probes of the follow-up: ownname.py, keep, closed, safari, large2. A trap: at a class-free day in India some probes find no class to tap.
'''
if 'Handover of P326' not in t: t = t.replace('<!-- P326 -->', '<!-- P326 -->\n' + H, 1)
open(p, 'w').write(t); print(len(rows), 'rows')
