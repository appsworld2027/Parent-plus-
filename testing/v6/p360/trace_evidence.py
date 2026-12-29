"""Done once, 28 Dec 2026; running it again brings back FAIL for 06, 41, 46, 49 and 73, which are repaired (P363). P360: writes the proofs of V6-R-01 to 74 into the column `evidence` of TRACE.csv, in the form P363's check reads: row:<test_id>, test:<path>#<words of the title>, FAIL:QA-DEF-<n>, NOT RUN:<reason>. Only those rows, only that column; what stood there stays. python3 testing/v6/p360/trace_evidence.py"""
import csv, io, re
T, R = 'docs/product/coach-v6/TRACE.csv', 'testing/results/2026-12-28/Q360g-v66-rules-01-74/RESULTS.csv'
rows = list(csv.DictReader(open(R))); by = {}
for r in rows: by.setdefault('V6-R-' + re.search(r'-R(\d\d)-', r['row_id'])[1], []).append(r)
def tests(r):
    for f, t in re.findall(r'((?:tests|testing/v6)/[\w./+-]+\.(?:spec|test)\.tsx?) › ([^;›]+)', r['actual']):
        src = open(f, errors='replace').read()
        for p in re.split(r'…|\.\.\.|\(|"|“|”|,|:', t):
            p = p.strip(' .')
            if len(p) >= 18 and p in src: yield f'test:{f}#{p}'; break
out = []
for line in csv.reader(open(T, newline='')):
    if line[0] in by:
        have = [e for e in line[8].split(';') if e and not re.match(r'(row:|test:|FAIL:|NOT RUN:)', e)]; new = []
        for r in by[line[0]]:
            if r['status'] == 'PASS': new += [f"row:{r['row_id']}"] + (list(tests(r)) if 'p360' not in r['actual'] else [])
            elif r['status'] == 'FAIL': new.append('FAIL:' + re.match(r'QA-DEF-\d+', r['reason_if_not_pass'])[0])
            else: new.append('NOT RUN:' + re.sub(r'[;,]', ' ', r['reason_if_not_pass'])[:140].strip())
        line[8] = ';'.join(have + list(dict.fromkeys(new)))
    out.append(line)
b = io.StringIO(); csv.writer(b, lineterminator='\n').writerows(out); open(T, 'w', newline='').write(b.getvalue())
print(sum(l[8].count('row:') for l in out if l[0] in by), 'rows', sum(l[8].count('test:') for l in out if l[0] in by), 'tests', [l[0] for l in out if l[0] in by and not re.search('row:|test:', l[8])])
